/**
 * Validações leves do cliente, espelhando as regras dos DTOs do identity-service
 * (src/frontend zod-fields.constant.ts). O backend continua sendo a autoridade;
 * aqui só evitamos gastar uma chamada com dados obviamente inválidos.
 */
import { ApiError } from '@/services/api';

export const NAME_MIN = 2;
export const PASSWORD_MIN = 8;

/** Só os dígitos de um CPF/CNPJ mascarado. */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** CPF (11) ou CNPJ (14) — confere o tamanho; os dígitos o backend valida. */
export function isValidDocumentLength(value: string): boolean {
  const n = onlyDigits(value).length;
  return n === 11 || n === 14;
}

/** Mensagem amigável a partir de um erro de chamada à API. */
export function messageFromError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.isNetworkError
      ? 'Sem conexão com o servidor. Confira a internet e o EXPO_PUBLIC_API_URL.'
      : error.message;
  }
  return fallback;
}
