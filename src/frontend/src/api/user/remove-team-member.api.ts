import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

/** DELETE /users/me/team/:id — remove um membro da equipe (RF-101). Responde 204. */
export async function removeTeamMemberApi(memberId: string): Promise<void> {
  await api.delete(`${RoutesApi.USERS_ME_TEAM}/${memberId}`);
}
