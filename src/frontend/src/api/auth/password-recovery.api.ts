import { api, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

/**
 * POST /auth/forgot-password — pede o link de redefinição (RF-102).
 * Responde 204 mesmo para e-mail inexistente, para não revelar quem tem conta.
 */
export async function forgotPasswordApi(email: string): Promise<void> {
  await api.post(RoutesApi.AUTH_FORGOT_PASSWORD, { email }, {
    headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' },
  });
}

/**
 * POST /auth/reset-password — grava a nova senha com o token do link (RF-102).
 * Erro 400 quando o link está inválido ou passou dos 30 minutos.
 */
export async function resetPasswordApi(token: string, newPassword: string): Promise<void> {
  await api.post(RoutesApi.AUTH_RESET_PASSWORD, { token, newPassword }, {
    headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' },
  });
}
