import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { API_URL, REQUEST_TIMEOUT_MS } from '@/config/env';

/**
 * Cliente HTTP único do app — espelha o `src/lib/axios.ts` do cliente web.
 *
 * `baseURL` sempre aponta para o API Gateway (nunca para a porta de um serviço):
 * ele roteia para os microsserviços (identity, catalog, orders...). Diferente do
 * web, que usa cookie `HttpOnly`, o app guarda o JWT em armazenamento seguro
 * (expo-secure-store) e o envia no cabeçalho `Authorization` — por isso o token
 * é injetado aqui por um interceptor, e não por `withCredentials`.
 */
export const http = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
});

/** Cabeçalho que evita o logout automático no 401 (ex.: tela de login). */
export const SKIP_AUTH_REDIRECT_HEADER = 'X-Skip-Auth-Redirect';

/**
 * Erro padronizado das chamadas à API.
 * - status > 0: resposta do backend ({ statusCode, message } — AllExceptionsFilter)
 * - status = 0: sem resposta (sem internet, servidor fora, tempo esgotado)
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isNetworkError() {
    return this.status === 0;
  }

  /** Converte um erro do axios na mensagem amigável do backend. */
  static from(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    if (error instanceof AxiosError) {
      if (!error.response) return new ApiError(0, 'Sem conexão com o servidor');
      const { status, data } = error.response;
      const raw = (data as { message?: unknown } | null)?.message;
      const message = Array.isArray(raw)
        ? raw.filter(Boolean).join('\n')
        : typeof raw === 'string' && raw.trim()
          ? raw
          : `Erro ${status}`;
      return new ApiError(status, message);
    }
    return new ApiError(0, error instanceof Error ? error.message : 'Falha inesperada');
  }
}

let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

/** Chamado pelo AuthContext ao entrar/sair: injeta o token em toda requisição. */
export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** O AuthContext registra aqui o que fazer quando o token expira (401). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

http.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const naoAutorizado = error.response?.status === 401;
    const ignorarLogout = error.config?.headers?.[SKIP_AUTH_REDIRECT_HEADER] === 'true';
    // 401 fora das rotas públicas de autenticação = token expirado, senha trocada
    // ou conta excluída: encerra a sessão. Em /auth/login e /auth/register o 401
    // é credencial inválida e não deve derrubar sessão nenhuma.
    if (naoAutorizado && !ignorarLogout && accessToken) onUnauthorized?.();
    return Promise.reject(ApiError.from(error));
  },
);

type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown };

/**
 * Atalho compatível com os services da portaria (checkin, events): faz a
 * chamada pelo axios e devolve só o corpo já tipado. Novas telas podem usar o
 * `http` diretamente, como no web.
 */
export async function apiFetch<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  const config: AxiosRequestConfig = { url: path, method, data: body };
  const response = await http.request<T>(config);
  return response.status === 204 ? (null as T) : response.data;
}
