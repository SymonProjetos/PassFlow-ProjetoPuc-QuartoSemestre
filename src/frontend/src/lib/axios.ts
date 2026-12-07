import axios from 'axios';

/**
 * Cliente HTTP único do front: toda chamada passa por aqui.
 *
 * `baseURL` aponta para o API Gateway, que roteia para os microsserviços
 * (src/backend/apps/api-gateway/src/routes.ts). Só variáveis NEXT_PUBLIC_*
 * chegam ao navegador — nenhum segredo entra neste arquivo.
 *
 * A sessão viaja no cookie `HttpOnly` que o identity-service grava no login:
 * o navegador o envia sozinho por causa de `withCredentials`, e o JavaScript
 * desta página nunca vê o JWT. É por isso que não existe aqui nenhuma função
 * do tipo `setAccessToken` — se houvesse, um XSS teria o que roubar.
 */
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  timeout: Number(process.env.NEXT_PUBLIC_REQUEST_TIMEOUT_MS ?? 10_000),
  headers: { Accept: 'application/json' },
  // envia o cookie de sessão também quando o gateway está em outra origem
  withCredentials: true,
});

/** Cabeçalho que evita o redirecionamento automático no 401 (ex.: tela de login). */
export const SKIP_AUTH_REDIRECT_HEADER = 'X-Skip-Auth-Redirect';

let onUnauthorized: (() => void) | null = null;

/** O AuthProvider registra aqui o que fazer quando a sessão cai (401). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const naoAutorizado = error.response?.status === 401;
    const ignorarRedirecionamento =
      error.config?.headers?.[SKIP_AUTH_REDIRECT_HEADER] === 'true';

    // 401 fora das rotas públicas de autenticação = cookie expirado, senha
    // trocada ou conta excluída (o gateway confere a sessão em
    // GET /users/me/session). Nas rotas de login e cadastro, 401 é credencial
    // inválida e não deve encerrar sessão nenhuma.
    if (naoAutorizado && !ignorarRedirecionamento) onUnauthorized?.();

    return Promise.reject(error);
  },
);
