import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { UpdateProfileParams, UserProfile } from '@/utils/types/auth.type';

/**
 * PATCH /users/me — atualiza nome e/ou senha (RF-101).
 * Trocar a senha encerra todas as sessões, inclusive a atual: depois desta
 * chamada o usuário precisa entrar de novo com a senha nova.
 */
export async function updateProfileApi(params: UpdateProfileParams): Promise<UserProfile> {
  const { data } = await api.patch<UserProfile>(RoutesApi.USERS_ME, params);
  return data;
}
