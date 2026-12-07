import { http } from './api';
import type { SessionUser, UserRole } from './auth';

/**
 * Perfil e conta do usuário (RF-101 e RF-103) — espelha os endpoints que o
 * cliente web consome em src/frontend/src/api/user/*. Todas as chamadas exigem
 * sessão: o token é injetado pelo interceptor do `http` (services/api.ts).
 */

/** Perfil completo de GET/PATCH /users/me. */
export interface UserProfile extends SessionUser {
  document: string | null;
  contactEmail?: string | null;
  phone?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfileParams {
  name?: string;
  /** CPF só com dígitos; só pode ser definido uma vez (RF-101). */
  document?: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface RequestEmailChangeParams {
  newEmail: string;
  currentPassword: string;
}

/** GET /users/me — dados da tela Meu Perfil (RF-101). */
export async function getProfile(): Promise<UserProfile> {
  const { data } = await http.get<UserProfile>('/users/me');
  return data;
}

/**
 * PATCH /users/me — atualiza nome e/ou senha (RF-101). Trocar a senha encerra
 * todas as sessões, inclusive a atual: depois o usuário entra de novo.
 */
export async function updateProfile(params: UpdateProfileParams): Promise<UserProfile> {
  const { data } = await http.patch<UserProfile>('/users/me', params);
  return data;
}

/**
 * POST /users/me/email-change — pede a troca do e-mail de login (RF-101).
 * Exige a senha atual; o link de confirmação é enviado ao novo e-mail.
 */
export async function requestEmailChange(params: RequestEmailChangeParams): Promise<void> {
  await http.post('/users/me/email-change', params);
}

/**
 * DELETE /users/me — exclusão definitiva com anonimização dos dados pessoais,
 * conforme a LGPD (RF-103). Responde 204.
 */
export async function deleteAccount(): Promise<void> {
  await http.delete('/users/me');
}

/* -------------------------------------------------------------------------- */
/* Gestão de Equipe (RF-101) — espelha src/frontend/src/api/user/*-team-*.ts   */
/* -------------------------------------------------------------------------- */

/** Perfis que o organizador pode atribuir (espelha ORGANIZER_ASSIGNABLE_ROLES no backend). */
export type TeamMemberRole = 'org_admin' | 'gate_operator' | 'box_office';

/** Membro da equipe do organizador (GET /users/me/team). */
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

/** Corpo de POST /users/me/team — o backend não aceita CPF/CNPJ aqui. */
export interface CreateTeamMemberParams {
  name: string;
  email: string;
  role: TeamMemberRole;
}

/**
 * Resposta de POST /users/me/team: o membro criado mais a senha temporária,
 * exibida uma única vez para o organizador repassar ao colaborador.
 */
export interface TeamMemberCreated extends TeamMember {
  temporaryPassword: string;
}

/** GET /users/me/team — membros da equipe do organizador (RF-101). */
export async function listTeam(): Promise<TeamMember[]> {
  const { data } = await http.get<TeamMember[]>('/users/me/team');
  return data;
}

/** POST /users/me/team — adiciona um membro e devolve a senha temporária (RF-101). */
export async function createTeamMember(params: CreateTeamMemberParams): Promise<TeamMemberCreated> {
  const { data } = await http.post<TeamMemberCreated>('/users/me/team', params);
  return data;
}

/** DELETE /users/me/team/:id — remove um membro da equipe (RF-101). Responde 204. */
export async function removeTeamMember(memberId: string): Promise<void> {
  await http.delete(`/users/me/team/${memberId}`);
}
