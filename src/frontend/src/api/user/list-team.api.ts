import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { TeamMember } from '@/utils/types/auth.type';

/** GET /users/me/team — membros da equipe do organizador (RF-101). */
export async function listTeamApi(): Promise<TeamMember[]> {
  const { data } = await api.get<TeamMember[]>(RoutesApi.USERS_ME_TEAM);
  return data;
}
