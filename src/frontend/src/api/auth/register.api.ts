import { api, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { AuthResponse, RegisterParams } from '@/utils/types/auth.type';

/**
 * POST /auth/register — cadastro de cliente ou organizador (RF-101).
 * Responde 201 com o JWT, então o usuário já entra logado.
 * Erros: 400 (dados inválidos) · 409 (e-mail já cadastrado) · 429 (limite).
 */
export async function registerApi(params: RegisterParams): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>(RoutesApi.AUTH_REGISTER, params, {
    headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' },
  });
  return data;
}
