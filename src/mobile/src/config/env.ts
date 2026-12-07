/**
 * Endereço do API Gateway (sempre o gateway, nunca a porta de um serviço).
 * Definido em `.env` → EXPO_PUBLIC_API_URL. Veja o `.env.example`.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1').replace(
  /\/+$/,
  '',
);

/** Tempo máximo de espera por uma resposta da API. */
export const REQUEST_TIMEOUT_MS = 8000;
