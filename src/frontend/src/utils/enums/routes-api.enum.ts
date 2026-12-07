/**
 * Rotas do API Gateway consumidas pelo cliente web.
 * Caminhos relativos à `baseURL` do axios (NEXT_PUBLIC_API_URL).
 * Contrato documentado em docs/backend-apis.md, seção 3.
 */
export enum RoutesApi {
  AUTH_REGISTER = '/auth/register',
  AUTH_LOGIN = '/auth/login',
  AUTH_LOGOUT = '/auth/logout',
  AUTH_FORGOT_PASSWORD = '/auth/forgot-password',
  AUTH_RESET_PASSWORD = '/auth/reset-password',
  USERS_ME = '/users/me',
  USERS_ME_ORGANIZATION = '/users/me/organization',
  USERS_ME_TEAM = '/users/me/team',
  USERS_ME_EMAIL_CHANGE = '/users/me/email-change',
  USERS_EMAIL_CHANGE_CONFIRM = '/users/email-change/confirm',
  EVENTS = '/events',
  EVENTS_MINE = '/events/mine',
  CEP_LOOKUP = '/cep',
  EVENT_SECTORS = '/events',
  DASHBOARD_EVENTS = '/dashboard/events',
  DASHBOARD_SALES = '/dashboard/sales',
  RESERVATIONS = '/reservations',
  ORDERS = '/orders',
  ORDERS_ME = '/orders/me',
  TICKETS = '/tickets',
  TICKETS_ME = '/tickets/me',
}
