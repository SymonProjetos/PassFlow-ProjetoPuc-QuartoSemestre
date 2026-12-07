/**
 * Perfis de acesso do PassFlow (contexto.md, seção 4.4).
 * O perfil viaja dentro do JWT e é conferido pelo RolesGuard em cada serviço.
 */
export enum UserRole {
  CUSTOMER = 'customer',
  ORGANIZER = 'organizer',
  /**
   * Administrador da Organização: perfil que o organizador cria para ajudar a
   * gerenciar a própria organização (eventos, relatórios e equipe), com os mesmos
   * menus do organizador. Fica vinculado ao organizador dono por `organizerId` e,
   * ao contrário do ADMIN, não tem alcance sobre o sistema inteiro.
   */
  ORG_ADMIN = 'org_admin',
  GATE_OPERATOR = 'gate_operator',
  BOX_OFFICE = 'box_office',
  ADMIN = 'admin',
}
