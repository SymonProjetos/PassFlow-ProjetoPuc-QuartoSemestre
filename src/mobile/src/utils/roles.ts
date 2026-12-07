import type { TeamMemberRole } from '@/services/profile';
import type { UserRole } from '@/services/auth';

/** Rótulo amigável de cada perfil, usado nos selos e listas (espelha USER_ROLE_LABEL do web). */
export const ROLE_LABEL: Record<UserRole, string> = {
  customer: 'Comprador',
  organizer: 'Organizador',
  org_admin: 'Administrador',
  gate_operator: 'Operador de Portaria',
  box_office: 'Bilheteria',
  admin: 'Administrador',
};

/** Rótulo para o selo do perfil no cartão de "Meu Perfil"; o comprador não exibe selo. */
export function roleBadgeLabel(role: UserRole): string | null {
  return role === 'customer' ? null : ROLE_LABEL[role];
}

/** Perfis com acesso à Gestão de Equipe (o organizador e o administrador da organização). */
export function canManageTeam(role: UserRole | undefined | null): boolean {
  return role === 'organizer' || role === 'org_admin';
}

/**
 * Perfis que um organizador pode atribuir a um novo membro — espelha
 * ORGANIZER_ASSIGNABLE_ROLES do backend (create-team-member.dto.ts). O cadastro
 * de membro NÃO aceita CPF/CNPJ e devolve uma senha temporária (sem envio de
 * e-mail), então a tela de equipe segue este contrato real, não o do mockup.
 */
export const ASSIGNABLE_ROLES: { role: TeamMemberRole; label: string; description: string }[] = [
  {
    role: 'org_admin',
    label: 'Administrador',
    description: 'Gerencia a organização, os eventos, as vendas e a equipe.',
  },
  {
    role: 'gate_operator',
    label: 'Operador de Portaria',
    description: 'Valida ingressos e acompanha o check-in na portaria.',
  },
  {
    role: 'box_office',
    label: 'Bilheteria',
    description: 'Vende e emite ingressos no balcão de atendimento.',
  },
];

/** Inicial exibida no avatar circular (primeira letra do nome). */
export function avatarInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}
