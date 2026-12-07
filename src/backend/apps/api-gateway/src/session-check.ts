import { Logger } from '@nestjs/common';

interface CacheEntry {
  active: boolean;
  until: number;
}

export interface SessionCheckOptions {
  /** quanto tempo uma sessão ativa fica em cache antes de perguntar de novo */
  cacheMs?: number;
  /** cache curto quando o identity não responde, para não martelar o serviço */
  unavailableCacheMs?: number;
  timeoutMs?: number;
  /** acima disso, entradas vencidas são descartadas */
  maxEntries?: number;
}

/**
 * Revogação de sessões (RF-102, RF-103). O JWT é validado só pela assinatura, então
 * um token emitido antes de uma troca de senha ou da exclusão da conta continuaria
 * aceito até expirar. O gateway pergunta ao identity (GET /users/me/session) se o
 * token ainda vale e guarda a resposta em memória:
 * - sessão ativa: em cache por `cacheMs` (a revogação vale em até 30 s);
 * - sessão encerrada: em cache até o token expirar (não volta a valer);
 * - identity fora do ar: deixa passar. A assinatura já foi conferida, e catálogo,
 *   compra e portaria não podem parar por causa do identity.
 */
export class SessionCheck {
  private readonly logger = new Logger(SessionCheck.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly cacheMs: number;
  private readonly unavailableCacheMs: number;
  private readonly timeoutMs: number;
  private readonly maxEntries: number;

  constructor(
    private readonly identityUrl: string,
    opts: SessionCheckOptions = {},
  ) {
    this.cacheMs = opts.cacheMs ?? 30_000;
    this.unavailableCacheMs = opts.unavailableCacheMs ?? 5_000;
    this.timeoutMs = opts.timeoutMs ?? 2_000;
    this.maxEntries = opts.maxEntries ?? 10_000;
  }

  /**
   * @param expiresAt `exp` do token, em segundos
   * @param remember false para conferir sem guardar no cache
   */
  async isActive(token: string, expiresAt?: number, remember = true): Promise<boolean> {
    const now = Date.now();
    const cached = remember ? this.cache.get(token) : undefined;
    if (cached && cached.until > now) return cached.active;

    const expiresAtMs = expiresAt ? expiresAt * 1000 : now + this.cacheMs;
    let active: boolean;
    let until: number;
    try {
      const res = await fetch(`${this.identityUrl}/api/v1/users/me/session`, {
        headers: { authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (res.status === 401 || res.status === 404) {
        active = false;
        until = expiresAtMs;
      } else if (res.ok) {
        active = true;
        until = Math.min(now + this.cacheMs, expiresAtMs);
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      this.logger.warn(
        `identity-service indisponível para conferir a sessão (${(err as Error).message}); liberando`,
      );
      active = true;
      until = now + this.unavailableCacheMs;
    }

    if (remember) this.remember(token, { active, until });
    return active;
  }

  /** Descarta o que estiver em cache para o token: a próxima requisição confere de novo. */
  forget(token: string): void {
    this.cache.delete(token);
  }

  private remember(token: string, entry: CacheEntry) {
    if (this.cache.size >= this.maxEntries) {
      const now = Date.now();
      for (const [key, value] of this.cache) {
        if (value.until <= now) this.cache.delete(key);
      }
      // tudo ainda válido: descarta as mais antigas (Map mantém a ordem de inserção)
      for (const key of this.cache.keys()) {
        if (this.cache.size < this.maxEntries) break;
        this.cache.delete(key);
      }
    }
    this.cache.set(token, entry);
  }
}
