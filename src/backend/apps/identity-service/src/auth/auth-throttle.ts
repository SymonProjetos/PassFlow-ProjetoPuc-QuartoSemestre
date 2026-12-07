import { minutes, ThrottlerModuleOptions } from '@nestjs/throttler';

/**
 * Limite de tentativas das rotas de autenticação (RF-102). Dois contadores:
 * - `ip`: freia um mesmo cliente disparando muitas requisições;
 * - `email`: freia tentativas contra a mesma conta, mesmo vindo de vários IPs
 *   (força bruta de senha e gasto da cota do EmailJS no forgot-password).
 * O IP real chega pelo X-Forwarded-For do gateway (trust proxy no bootstrap).
 * Os contadores ficam em memória: com mais de uma instância do identity, troque
 * o storage por um compartilhado (ex.: Redis).
 */
export const AUTH_THROTTLE = {
  ip: { limit: 20, ttl: minutes(1) },
  email: { limit: 10, ttl: minutes(15) },
  /** forgot-password dispara e-mail: limite menor por conta */
  forgotPasswordEmail: { limit: 3, ttl: minutes(15) },
} as const;

export const TOO_MANY_ATTEMPTS = 'Muitas tentativas. Aguarde alguns minutos e tente novamente';

/** Conta por e-mail do corpo da requisição; sem e-mail, cai no IP. */
export function emailTracker(req: { body?: { email?: unknown }; ip?: string }): string {
  const email = req.body?.email;
  return typeof email === 'string' && email.trim()
    ? `email:${email.trim().toLowerCase()}`
    : `ip:${req.ip}`;
}

export const authThrottlerOptions: ThrottlerModuleOptions = {
  errorMessage: TOO_MANY_ATTEMPTS,
  throttlers: [
    { name: 'ip', ...AUTH_THROTTLE.ip },
    { name: 'email', ...AUTH_THROTTLE.email, getTracker: emailTracker },
  ],
};
