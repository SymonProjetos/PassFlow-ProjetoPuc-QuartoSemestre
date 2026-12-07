import { api, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { AuthResponse, LoginParams } from '@/utils/types/auth.type';

/**
 * POST /auth/login — autenticação por e-mail e senha (RF-102).
 * O 401 aqui é credencial inválida: não deve derrubar nenhuma sessão.
 */
export async function loginApi(params: LoginParams): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>(RoutesApi.AUTH_LOGIN, params, {
    headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' },
  });
  return data;
}
