import { AppRoutes } from './app-routes.enum';

/** Perfis de acesso do backend (libs/common/src/auth/user-role.enum.ts). */
export enum UserRole {
  CUSTOMER = 'customer',
  ORGANIZER = 'organizer',
  /** Administrador da Organização: ajuda o organizador a gerenciar a própria organização. */
  ORG_ADMIN = 'org_admin',
  GATE_OPERATOR = 'gate_operator',
  BOX_OFFICE = 'box_office',
  ADMIN = 'admin',
}

/** Perfis que podem se autocadastrar (RegisterDto.SELF_REGISTER_ROLES). */
export type SelfRegisterRole = UserRole.CUSTOMER | UserRole.ORGANIZER;

/**
 * Perfis com acesso ao painel do organizador (Visão Geral, Eventos, Relatórios e Gestão
 * de Equipe): o próprio ORGANIZER e o ORG_ADMIN que gerencia a organização em seu nome.
 */
export const ORGANIZER_ROLES: readonly UserRole[] = [UserRole.ORGANIZER, UserRole.ORG_ADMIN];

/**
 * Perfis que podem abrir a Portaria (validação de ingressos): o operador de
 * portaria e também o organizador/administrador da organização, que acompanham a
 * entrada pelo mesmo painel.
 */
export const GATE_ROLES: readonly UserRole[] = [
  UserRole.GATE_OPERATOR,
  UserRole.ORGANIZER,
  UserRole.ORG_ADMIN,
];

/** Perfil pertence à organização (vê o painel, não a home de cliente). */
export function isOrganizerRole(role: UserRole): boolean {
  return ORGANIZER_ROLES.includes(role);
}

/**
 * Tela inicial de cada perfil após o login (RF-102) — sempre uma página que o
 * próprio perfil consegue abrir, para não cair em laço de redirecionamento:
 * - Organizador / Administrador da Organização → painel do organizador.
 * - Operador de portaria → tela de validação de ingressos (Portaria).
 * - Cliente, bilheteria e administrador da plataforma → home de eventos
 *   ("Encontre os melhores shows..."), de onde o balcão também vende.
 */
export function homeRouteForRole(role: UserRole): AppRoutes {
  if (isOrganizerRole(role)) return AppRoutes.PANEL;
  if (role === UserRole.GATE_OPERATOR) return AppRoutes.PANEL_GATE;
  return AppRoutes.HOME;
}

/** Rótulo de cada perfil nas telas. */
export const USER_ROLE_LABEL: Record<UserRole, string> = {
  [UserRole.CUSTOMER]: 'Cliente',
  [UserRole.ORGANIZER]: 'Organizador',
  [UserRole.ORG_ADMIN]: 'Administrador da Organização',
  [UserRole.GATE_OPERATOR]: 'Portaria',
  [UserRole.BOX_OFFICE]: 'Bilheteria',
  [UserRole.ADMIN]: 'Administrador',
};
