import { formatCurrency } from '../format-currency.helper';
import { formatDate, formatHour } from '../format-date.helper';

describe('Helpers de moeda e data (RF-119)', () => {
  it('formata centavos inteiros em Real brasileiro sem erro de ponto flutuante', () => {
    expect(formatCurrency(12345).replace(/\u00a0/g, ' ')).toBe('R$ 123,45');
    expect(formatCurrency(0).replace(/\u00a0/g, ' ')).toBe('R$ 0,00');
  });

  it('converte timestamps UTC para o fuso America/Sao_Paulo', () => {
    // 23:00 UTC equivale a 20:00 em Brasília (UTC-3)
    expect(formatDate('2026-10-30T23:00:00.000Z')).toContain('30/10/2026');
    expect(formatDate('2026-10-30T23:00:00.000Z')).toContain('20:00');
    expect(formatHour('2026-10-30T23:00:00.000Z')).toBe('20:00');
  });

  it('trata data inválida de forma segura sem quebrar a tela', () => {
    expect(formatDate('data-invalida')).toBe('-');
    expect(formatHour('data-invalida')).toBe('data-invalida');
  });
});

