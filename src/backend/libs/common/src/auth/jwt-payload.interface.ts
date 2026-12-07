import { UserRole } from './user-role.enum';

/** Conteúdo do token emitido pelo identity-service. */
export interface JwtPayload {
  /** id do usuário (uuid) */
  sub: string;
  email: string;
  role: UserRole;
  /**
   * Id do organizador dono, para membros da equipe (org_admin, operador, bilheteria).
   * Null para o próprio organizador e demais perfis. Permite que o painel resolva os
   * eventos da organização a partir de um membro (RF-101/119).
   */
  organizerId?: string | null;
  /** emitido em (segundos), preenchido pelo jsonwebtoken ao assinar */
  iat?: number;
  /** expira em (segundos) */
  exp?: number;
}

/** Usuário autenticado disponível em `request.user` e via @CurrentUser(). */
export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  /** Id do organizador dono (membros da equipe); null para o próprio organizador. */
  organizerId?: string | null;
  /** `iat` do token (segundos): usado para saber se a sessão foi encerrada depois */
  issuedAt?: number;
}
