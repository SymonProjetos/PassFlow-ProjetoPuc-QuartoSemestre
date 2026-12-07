/** Rotas de navegação do cliente web (src/app). */
export enum AppRoutes {
  HOME = '/',
  LOGIN = '/login',
  REGISTER = '/cadastro',
  FORGOT_PASSWORD = '/esqueci-senha',
  /** Precisa casar com PASSWORD_RESET_URL do identity-service. */
  RESET_PASSWORD = '/reset-password',
  /** Precisa casar com EMAIL_CHANGE_URL do identity-service. */
  CONFIRM_EMAIL = '/confirmar-email',
  ACCOUNT = '/minha-conta',
  PANEL = '/painel',
  PANEL_SALES = '/painel/vendas',
  /** Portaria/validação dentro do painel — tela inicial do operador de portaria. */
  PANEL_GATE = '/painel/portaria',
  PANEL_EVENTS = '/painel/eventos',
  PANEL_EVENT_NEW = '/painel/eventos/novo',
  PANEL_REPORTS = '/painel/relatorios',
  CHECKOUT = '/checkout',
  PAYMENT_SUCCESS = '/payment/success',
  PAYMENT_CANCEL = '/payment/cancel',
  WALLET = '/carteira',
  GATE = '/painel/portaria',
  PANEL_SETTINGS = '/painel/configuracoes',
  HELP = '/ajuda',
  CONTACT = '/contato',
}
