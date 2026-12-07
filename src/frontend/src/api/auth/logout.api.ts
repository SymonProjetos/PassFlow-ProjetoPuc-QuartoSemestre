import { api, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

/**
 * POST /auth/logout — apaga o cookie de sessão do navegador (RF-102).
 * Um 401 aqui não é problema: a sessão já não valia, e o objetivo (sair) foi
 * alcançado do mesmo jeito.
 */
export async function logoutApi(): Promise<void> {
  await api.post(RoutesApi.AUTH_LOGOUT, undefined, {
    headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' },
  });
}
