import { formatCurrency } from '../format-currency.helper';
import { formatDate } from '../format-date.helper';

describe('Format helpers (RF-109, RF-111, RF-113)', () => {
  describe('formatCurrency', () => {
    it('formata valor em centavos para moeda BRL', () => {
      const result = formatCurrency(12000);
      expect(result).toMatch(/120,00/);
    });

    it('formata centavos menores que 1 real', () => {
      const result = formatCurrency(50);
      expect(result).toMatch(/0,50/);
    });

    it('retorna R$ 0,00 para valores inválidos', () => {
      expect(formatCurrency(NaN)).toBe('R$ 0,00');
    });
  });

  describe('formatDate', () => {
    it('formata string ISO para formato legível', () => {
      const formatted = formatDate('2026-10-15T20:00:00.000Z');
      expect(formatted).toContain('15/10/2026');
    });

    it('retorna traço para valores vazios ou inválidos', () => {
      expect(formatDate(undefined)).toBe('-');
      expect(formatDate('data-invalida')).toBe('-');
    });
  });
});

