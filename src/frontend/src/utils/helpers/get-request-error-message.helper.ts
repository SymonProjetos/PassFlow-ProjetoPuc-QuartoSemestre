import { AxiosError } from 'axios';
import { defaultRequestErrorMessage } from '@/utils/constants/default-error-message.constant';

function isTechnicalParseError(text: string): boolean {
  return (
    text.includes('is not valid JSON') ||
    text.includes('Unexpected token') ||
    text.includes('<!DOCTYPE') ||
    text.includes('SyntaxError')
  );
}

export function getRequestErrorMessage(error: unknown, fallback = defaultRequestErrorMessage): string {
  if (error instanceof AxiosError) {
    if (!error.response) {
      return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
    }

    const { status } = error.response;
    if (status === 429) {
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    }
    if (status >= 500) {
      return 'O serviço está indisponível no momento. Tente novamente em instantes.';
    }

    const data = error.response.data;

    if (typeof data === 'string' && isTechnicalParseError(data)) {
      return 'O serviço está indisponível no momento. Tente novamente em instantes.';
    }

    const { message } = (data && typeof data === 'object' ? data : {}) as { message?: unknown };
    if (Array.isArray(message)) {
      if (message.some((item) => typeof item === 'string' && /should not exist/i.test(item))) {
        return 'Confira os dados preenchidos e tente novamente.';
      }
      const juntos = message.filter(Boolean).join('\n');
      if (juntos) return juntos;
    }

    if (typeof message === 'string' && message.trim()) {
      if (isTechnicalParseError(message)) {
        return 'O serviço está indisponível no momento. Tente novamente em instantes.';
      }
      return message;
    }

    return fallback;
  }

  if (error instanceof Error) {
    if (isTechnicalParseError(error.message)) {
      return 'O serviço está indisponível no momento. Tente novamente em instantes.';
    }
    return error.message || fallback;
  }

  if (typeof error === 'string') {
    if (isTechnicalParseError(error)) {
      return 'O serviço está indisponível no momento. Tente novamente em instantes.';
    }
    return error || fallback;
  }

  return fallback;
}