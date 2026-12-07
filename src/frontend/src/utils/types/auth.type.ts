import type { SelfRegisterRole, UserRole } from '@/utils/enums/user-role.enum';

/** Usuário devolvido no login e no cadastro. */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

/**
 * Resposta de POST /auth/login e POST /auth/register.
 *
 * O cliente web usa apenas `user`: a sessão vem no cookie `HttpOnly` do
 * `Set-Cookie`. O `accessToken` segue no corpo porque o aplicativo móvel o
 * guarda em armazenamento seguro e o envia em `Authorization`.
 */
export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  /** Validade do token em segundos (JWT_EXPIRES_IN_SECONDS no backend). */
  expiresIn: number;
  user: SessionUser;
}

/** Perfil completo de GET/PATCH /users/me. */
export interface UserProfile extends SessionUser {
  document: string | null;
  /**
   * Configurações da Conta do organizador (Perfil da Empresa, RF-101). O backend
   * sempre devolve estes campos (null quando vazios); são opcionais no tipo para
   * não obrigar fixtures de outras telas que não os utilizam.
   */
  contactEmail?: string | null;
  phone?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Corpo de PATCH /users/me/organization (RF-101). Só os campos informados são salvos. */
export interface UpdateOrganizationParams {
  name?: string;
  contactEmail?: string;
  phone?: string;
}

/** Corpo de POST /users/me/email-change (RF-101) — troca do e-mail de login. */
export interface RequestEmailChangeParams {
  newEmail: string;
  currentPassword: string;
}

/** Membro da equipe do organizador (GET /users/me/team, RF-101). */
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

/** Perfis que o organizador pode atribuir a um membro (espelha ORGANIZER_ASSIGNABLE_ROLES). */
export type TeamMemberRole = UserRole.ORG_ADMIN | UserRole.GATE_OPERATOR | UserRole.BOX_OFFICE;

/** Corpo de POST /users/me/team (RF-101). */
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

export interface RegisterParams {
  name: string;
  email: string;
  password: string;
  role: SelfRegisterRole;
  /** CPF/CNPJ só com dígitos; obrigatório para o organizador. */
  document?: string;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface UpdateProfileParams {
  name?: string;
  /** CPF só com dígitos; só pode ser definido uma vez (RF-101). */
  document?: string;
  currentPassword?: string;
  newPassword?: string;
}
