import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { UserProfile } from '@/utils/types/auth.type';

/** GET /users/me — dados da tela Minha Conta (RF-101). */
export async function getProfileApi(): Promise<UserProfile> {
  const { data } = await api.get<UserProfile>(RoutesApi.USERS_ME);
  return data;
}
