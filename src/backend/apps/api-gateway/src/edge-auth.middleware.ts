import { JwtService } from '@nestjs/jwt';
import { JwtPayload, SESSION_COOKIE_DEFAULT_NAME } from '@passflow/common';
import { NextFunction, Request, Response } from 'express';
import { SessionCheck } from './session-check';

/** Rotas de autenticação não conferem a sessão: um token antigo no header não pode impedir o novo login. */
const AUTH_PREFIX = '/api/v1/auth/';
/** Troca de senha (PATCH) e exclusão de conta (DELETE) podem encerrar a sessão do próprio token. */
const OWN_ACCOUNT_PATH = '/api/v1/users/me';

/**
 * De onde veio o token desta requisição.
 * - `header`: `Authorization: Bearer` — aplicativo móvel e chamadas de serviço.
 * - `cookie`: cookie `HttpOnly` gravado no login — cliente web.
 */
type TokenSource = 'header' | 'cookie';

function extractToken(
  req: Request,
  cookieName: string,
): { token: string; source: TokenSource } | null {
  const header = req.headers.authorization;
  if (header) {
    const [scheme, token] = header.split(' ');
    // Header presente mas malformado continua sendo uma tentativa de autenticar:
    // devolve string vazia para cair na verificação e ser barrado com 401.
    return { token: scheme === 'Bearer' && token ? token : '', source: 'header' };
  }

  const cookies = req.cookies as Record<string, string> | undefined;
  const fromCookie = cookies?.[cookieName];
  return fromCookie ? { token: fromCookie, source: 'cookie' } : null;
}

/**
 * Autenticação de borda: se a requisição trouxer um token — no header
 * `Authorization` ou no cookie de sessão do navegador — ele é validado aqui, e
 * requisições com token inválido/expirado são barradas antes de chegar aos
 * serviços. Também barra tokens de sessões encerradas (troca de senha ou conta
 * excluída), via SessionCheck. A autorização (quem pode o quê) continua em cada
 * serviço (@Roles).
 *
 * Quando o token vem do cookie, o gateway o reescreve em `Authorization` antes
 * de repassar: os microsserviços continuam lendo apenas o header e não precisam
 * saber que existe um cookie.
 */
export function edgeAuthMiddleware(
  jwt: JwtService,
  sessions?: SessionCheck,
  /** Precisa casar com SESSION_COOKIE_NAME do identity-service. */
  cookieName: string = SESSION_COOKIE_DEFAULT_NAME,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (/^\/api\/v1\/payments\/redirect(?:\?|$)/.test(req.originalUrl)) {
      return next();
    }

    const extracted = extractToken(req, cookieName);
    if (!extracted) return next();

    const { token, source } = extracted;
    let payload: JwtPayload;
    try {
      if (!token) throw new Error('malformed');
      payload = await jwt.verifyAsync<JwtPayload>(token);
    } catch {
      return unauthorized(req, res, 'Token inválido ou expirado');
    }

    if (sessions && !req.originalUrl.startsWith(AUTH_PREFIX)) {
      // Se esta requisição puder encerrar a sessão, o resultado não vai para o cache:
      // senão o mesmo token seguiria aceito por até 30 s depois da exclusão da conta.
      const mayEndSession = req.method !== 'GET' && req.originalUrl.startsWith(OWN_ACCOUNT_PATH);
      if (mayEndSession) sessions.forget(token);
      if (!(await sessions.isActive(token, payload.exp, !mayEndSession))) {
        return unauthorized(req, res, 'Sessão encerrada. Faça login novamente');
      }
    }

    if (source === 'cookie') req.headers.authorization = `Bearer ${token}`;
    return next();
  };
}

function unauthorized(req: Request, res: Response, message: string) {
  return res.status(401).json({
    statusCode: 401,
    error: 'UNAUTHORIZED',
    message,
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
  });
}
