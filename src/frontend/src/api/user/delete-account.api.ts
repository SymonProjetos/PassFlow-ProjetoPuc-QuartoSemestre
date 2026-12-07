import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

/**
 * DELETE /users/me — exclusão definitiva com anonimização dos dados
 * pessoais, conforme a LGPD (RF-103). Responde 204.
 */
export async function deleteAccountApi(): Promise<void> {
  await api.delete(RoutesApi.USERS_ME);
}
