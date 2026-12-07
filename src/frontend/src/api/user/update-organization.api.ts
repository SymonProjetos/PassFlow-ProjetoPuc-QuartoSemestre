import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { UpdateOrganizationParams, UserProfile } from '@/utils/types/auth.type';

/**
 * PATCH /users/me/organization — Configurações da Conta do organizador:
 * Perfil da Empresa (RF-101). Só os campos informados são salvos.
 */
export async function updateOrganizationApi(
  params: UpdateOrganizationParams,
): Promise<UserProfile> {
  const { data } = await api.patch<UserProfile>(RoutesApi.USERS_ME_ORGANIZATION, params);
  return data;
}
