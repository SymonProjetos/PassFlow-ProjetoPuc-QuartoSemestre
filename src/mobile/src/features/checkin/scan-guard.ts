/**
 * Controla quando uma leitura da câmera deve virar uma validação.
 *
 * A câmera dispara o mesmo QR várias vezes por segundo. Sem esse controle:
 *  - um único ingresso geraria várias chamadas à API ao mesmo tempo;
 *  - logo depois do verde, o QR ainda na frente da câmera seria lido de novo e
 *    a tela mostraria vermelho ("já utilizado") para quem acabou de entrar.
 *
 * Regras: uma validação por vez (`busy`) e o MESMO código é ignorado por
 * `cooldownMs` depois que o resultado sai da tela. Outro código passa na hora.
 * Código DIGITADO ignora o intervalo: foi intenção do operador, não releitura da câmera.
 */
export function createScanGuard(cooldownMs = 4000, now: () => number = Date.now) {
  let busy = false;
  let last: { code: string; releasedAt: number } | null = null;

  return {
    /** true = pode validar este código agora (e marca como ocupado). */
    tryAcquire(code: string, { manual = false }: { manual?: boolean } = {}): boolean {
      if (busy) return false;
      const recentlyShown = last?.code === code && now() - last.releasedAt < cooldownMs;
      if (recentlyShown && !manual) return false;
      busy = true;
      last = { code, releasedAt: Number.POSITIVE_INFINITY };
      return true;
    },
    /** Chamar quando o resultado sai da tela: libera novas leituras. */
    release() {
      busy = false;
      if (last) last.releasedAt = now();
    },
    get busy() {
      return busy;
    },
  };
}

export type ScanGuard = ReturnType<typeof createScanGuard>;
