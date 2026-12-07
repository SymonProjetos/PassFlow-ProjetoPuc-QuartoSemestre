import { CookieOptions, Response } from 'express';

/**
 * Cookie de sessão do cliente web (RF-102).
 *
 * O JWT continua sendo devolvido no corpo da resposta, que é como o aplicativo
 * móvel o consome (guarda no armazenamento seguro do aparelho e manda em
 * `Authorization`). O navegador, que não tem armazenamento seguro equivalente,
 * recebe o mesmo token também neste cookie `HttpOnly`: assim o JavaScript da
 * página nunca toca no token e um XSS não consegue levá-lo embora.
 *
 * Os atributos são configuráveis por ambiente (ver `readSessionCookieSettings`),
 * porque desenvolvimento, homologação e produção costumam ficar em domínios e
 * protocolos diferentes. Os padrões são os seguros.
 */

/** Nome padrão do cookie. Pode ser trocado com `SESSION_COOKIE_NAME`. */
export const SESSION_COOKIE_DEFAULT_NAME = 'passflow_session';

export type SameSiteOption = 'strict' | 'lax' | 'none';

const SAME_SITE_OPTIONS: readonly SameSiteOption[] = ['strict', 'lax', 'none'];

export interface SessionCookieSettings {
  name: string;
  sameSite: SameSiteOption;
  /** `Secure`: o navegador só envia o cookie por HTTPS. */
  secure: boolean;
  /**
   * Domínio do cookie. Vazio em desenvolvimento (vale para `localhost`, que
   * ignora a porta). Em homologação/produção, o domínio comum entre o site e o
   * gateway — ex.: `.passflow.com` para `app.` e `api.passflow.com`.
   */
  domain?: string;
  /** Validade do cookie em segundos; acompanha a do JWT. */
  expiresInSeconds: number;
}

/** Lê um booleano do ambiente aceitando `true/false`, `1/0` e `yes/no`. */
function parseBoolean(value: string | undefined, padrao: boolean): boolean {
  if (value === undefined || value.trim() === '') return padrao;
  const normalizado = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'y', 'on'].includes(normalizado)) return true;
  if (['false', '0', 'no', 'n', 'off'].includes(normalizado)) return false;
  throw new Error(`SESSION_COOKIE_SECURE inválido: "${value}". Use true ou false`);
}

function parseSameSite(value: string | undefined, padrao: SameSiteOption): SameSiteOption {
  if (value === undefined || value.trim() === '') return padrao;
  const normalizado = value.trim().toLowerCase() as SameSiteOption;
  if (!SAME_SITE_OPTIONS.includes(normalizado)) {
    throw new Error(
      `SESSION_COOKIE_SAMESITE inválido: "${value}". Use ${SAME_SITE_OPTIONS.join(', ')}`,
    );
  }
  return normalizado;
}

/**
 * Monta as configurações do cookie a partir do ambiente.
 *
 * | Variável | Padrão | Observação |
 * | :--- | :--- | :--- |
 * | `SESSION_COOKIE_NAME` | `passflow_session` | Permite separar homolog e produção no mesmo domínio |
 * | `SESSION_COOKIE_SAMESITE` | `lax` | `lax` barra CSRF; use `none` só se o site estiver em outro domínio registrável |
 * | `SESSION_COOKIE_SECURE` | `true` em produção | Ligue em qualquer ambiente com HTTPS |
 * | `SESSION_COOKIE_DOMAIN` | *(vazio)* | Domínio comum entre site e gateway |
 *
 * `SameSite=None` exige `Secure`: os navegadores descartam o cookie sem ele.
 * Por isso a combinação é recusada na inicialização, e não silenciosamente
 * corrigida — numa homologação sem HTTPS o login simplesmente não funcionaria,
 * e um erro claro na subida é melhor do que uma sessão que nunca abre.
 */
export function readSessionCookieSettings(
  get: (key: string) => string | undefined,
): SessionCookieSettings {
  const emProducao = get('NODE_ENV') === 'production';

  const sameSite = parseSameSite(get('SESSION_COOKIE_SAMESITE'), 'lax');
  const secure = parseBoolean(get('SESSION_COOKIE_SECURE'), emProducao);

  if (sameSite === 'none' && !secure) {
    throw new Error(
      'SESSION_COOKIE_SAMESITE=none exige SESSION_COOKIE_SECURE=true (e HTTPS): ' +
        'sem Secure o navegador descarta o cookie de sessão',
    );
  }

  return {
    name: get('SESSION_COOKIE_NAME')?.trim() || SESSION_COOKIE_DEFAULT_NAME,
    sameSite,
    secure,
    domain: get('SESSION_COOKIE_DOMAIN')?.trim() || undefined,
    expiresInSeconds: Number(get('JWT_EXPIRES_IN_SECONDS') ?? 3600),
  };
}

function cookieOptions(settings: SessionCookieSettings): CookieOptions {
  return {
    httpOnly: true, // invisível para document.cookie
    sameSite: settings.sameSite,
    secure: settings.secure,
    path: '/',
    ...(settings.domain ? { domain: settings.domain } : {}),
  };
}

/** Grava o cookie de sessão (login e cadastro). */
export function setSessionCookie(
  res: Response,
  token: string,
  settings: SessionCookieSettings,
): void {
  res.cookie(settings.name, token, {
    ...cookieOptions(settings),
    maxAge: settings.expiresInSeconds * 1000,
  });
}

/**
 * Apaga o cookie de sessão (logout).
 * Os atributos precisam ser os mesmos do `set`, senão o navegador não casa o
 * cookie e deixa o antigo no lugar.
 */
export function clearSessionCookie(res: Response, settings: SessionCookieSettings): void {
  res.clearCookie(settings.name, cookieOptions(settings));
}
