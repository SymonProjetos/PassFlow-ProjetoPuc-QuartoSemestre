import { clearMask } from './clear-mask.helper';

/**
 * Máscara de telefone brasileiro aplicada enquanto se digita:
 * `(00) 0000-0000` para fixo (10 dígitos) e `(00) 00000-0000` para celular (11).
 * Descarta qualquer caractere não numérico e limita a 11 dígitos (DDD + número).
 */
export function applyPhoneMask(value: string): string {
  const digits = clearMask(value).slice(0, 11);

  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
