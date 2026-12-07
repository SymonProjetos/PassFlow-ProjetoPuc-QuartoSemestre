/**
 * Identidade visual do PassFlow no app.
 *
 * Paleta oficial da marca (a mesma do cliente web, em src/frontend globals.css):
 *   #002e62  azul-marinho  — cor primária, texto e ações
 *   #a5c63a  verde-limão   — destaque (acento), confirmações
 *   #e4fd97  verde-claro   — acento suave / áreas decorativas
 *   #fdfcfc  quase-branco  — fundo da aplicação
 */
export const colors = {
  /** Azul-marinho da marca: botões primários, títulos e links. */
  primary: '#002e62',
  primaryStrong: '#013d7a',
  primaryText: '#FFFFFF',

  /** Verde-limão da marca: ações de confirmação e realces. */
  accent: '#a5c63a',
  accentStrong: '#8fb128',
  accentSoft: '#e4fd97',
  /** Texto/ícone sobre o acento (azul-marinho, bom contraste). */
  accentText: '#002e62',

  background: '#fdfcfc',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F4F6',
  surfaceTint: '#f4f6fa',
  text: '#0f2340',
  textMuted: '#6b7280',
  placeholder: '#9ca3af',
  border: '#e5e7eb',
  backdrop: 'rgba(15, 35, 64, 0.58)',

  /** Fundo escuro da portaria: menos brilho em ambiente com pouca luz. */
  dark: '#0f2340',
  darkSurface: '#15325c',
  darkText: '#F8FAFC',

  success: '#067647',
  successSoft: '#ecfdf3',
  danger: '#b42318',
  dangerSoft: '#fef3f2',
  warning: '#D97706',
  warningSoft: '#fffbeb',
  urgency: '#ea580c',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Família tipográfica da marca para o logotipo (reaproveitada no web). */
export const fontSize = {
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  title: 26,
} as const;
