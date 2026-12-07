import { createHash, randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';

export const BCRYPT_ROUNDS = 10;

/** Hash bcrypt da senha (RNF-206). */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Token de redefinição de senha: o valor puro vai só no link do e-mail;
 * no banco fica apenas o SHA-256 (quem ler o banco não consegue usar o token).
 */
export function generateResetToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashResetToken(token) };
}

export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
