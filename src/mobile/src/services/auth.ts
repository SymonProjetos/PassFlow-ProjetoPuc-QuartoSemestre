import { http, SKIP_AUTH_REDIRECT_HEADER } from './api';

/** Perfis do backend (libs/common/src/auth/user-role.enum.ts). */
export type UserRole = 'customer' | 'organizer' | 'org_admin' | 'gate_operator' | 'box_office' | 'admin';

/** Perfis que podem se autocadastrar (RegisterDto.SELF_REGISTER_ROLES). */
export type SelfRegisterRole = 'customer' | 'organizer';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  /** Validade do token em segundos (JWT_EXPIRES_IN_SECONDS no backend). */
  expiresIn: number;
  user: SessionUser;
}

export interface RegisterParams {
  name: string;
  email: string;
  password: string;
  role: SelfRegisterRole;
  /** CPF/CNPJ só com dígitos; obrigatório para o organizador. */
  document?: string;
}

/** Evita derrubar sessão: nestas rotas públicas o 401 é credencial inválida. */
const skipLogout = { headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' } };

/** POST /auth/login — autenticação por e-mail e senha (RF-102). */
export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await http.post<AuthResponse>('/auth/login', { email, password }, skipLogout);
  return data;
}

/**
 * POST /auth/register — cadastro de cliente ou organizador (RF-101).
 * Responde 201 com o JWT, então o usuário já entra logado.
 */
export async function register(params: RegisterParams): Promise<AuthResponse> {
  const { data } = await http.post<AuthResponse>('/auth/register', params, skipLogout);
  return data;
}

/**
 * POST /auth/forgot-password — pede o link de redefinição de senha (RF-102).
 * Responde 204 mesmo para e-mail inexistente, para não revelar quem tem conta.
 */
export async function forgotPassword(email: string): Promise<void> {
  await http.post('/auth/forgot-password', { email: email.trim() }, skipLogout);
}
