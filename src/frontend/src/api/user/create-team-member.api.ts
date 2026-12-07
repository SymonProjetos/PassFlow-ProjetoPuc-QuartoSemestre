import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { CreateTeamMemberParams, TeamMemberCreated } from '@/utils/types/auth.type';

/**
 * POST /users/me/team — adiciona um membro à equipe (RF-101). A resposta traz a
 * senha temporária, exibida uma única vez para o organizador repassar ao colaborador.
 */
export async function createTeamMemberApi(
  params: CreateTeamMemberParams,
): Promise<TeamMemberCreated> {
  const { data } = await api.post<TeamMemberCreated>(RoutesApi.USERS_ME_TEAM, params);
  return data;
}
