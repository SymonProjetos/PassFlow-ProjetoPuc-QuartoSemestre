import { ApiError } from '@/services/api';
import { feedbackFromError, feedbackFromResult, formatUsedAt } from './feedback';

const NOW = new Date(2026, 9, 3, 21, 30); // 03/10/2026 21:30 (horário local)
const ticket = {
  id: 't1',
  code: 'abc',
  eventId: 'e1',
  sectorId: 's1',
  seatId: null,
  usedAt: null,
};

describe('feedbackFromResult', () => {
  it('ingresso válido → verde, com o nome do setor', () => {
    const feedback = feedbackFromResult({ allowed: true, ticket }, () => 'Pista', NOW);
    expect(feedback).toEqual({
      tone: 'success',
      title: 'Entrada liberada',
      detail: 'Setor Pista',
      outcome: 'allowed',
    });
  });

  it('mostra o assento em evento com lugar marcado', () => {
    const feedback = feedbackFromResult(
      { allowed: true, ticket: { ...ticket, seatId: 'F12' } },
      () => 'Plateia',
      NOW,
    );
    expect(feedback.detail).toBe('Setor Plateia · Assento F12');
  });

  it('sem o nome do setor, não quebra', () => {
    expect(feedbackFromResult({ allowed: true, ticket }, undefined, NOW).detail).toBe('Setor —');
  });

  it('já utilizado hoje → vermelho com o horário da entrada', () => {
    const usedAt = new Date(2026, 9, 3, 21, 7).toISOString();
    const feedback = feedbackFromResult({ allowed: false, reason: 'already_used', usedAt }, undefined, NOW);
    expect(feedback).toMatchObject({
      tone: 'danger',
      title: 'Ingresso já utilizado',
      detail: 'Entrada registrada às 21:07.',
      outcome: 'denied',
    });
  });

  it('já utilizado em outro dia → mostra a data', () => {
    const usedAt = new Date(2026, 9, 2, 20, 0).toISOString();
    const feedback = feedbackFromResult({ allowed: false, reason: 'already_used', usedAt }, undefined, NOW);
    expect(feedback.detail).toBe('Entrada registrada em 02/10 às 20:00.');
  });

  it.each([
    ['not_found', 'Ingresso inválido'],
    ['cancelled', 'Ingresso cancelado'],
    ['wrong_event', 'Ingresso de outro evento'],
  ] as const)('%s → vermelho "%s"', (reason, title) => {
    expect(feedbackFromResult({ allowed: false, reason }, undefined, NOW)).toMatchObject({
      tone: 'danger',
      title,
      outcome: 'denied',
    });
  });
});

describe('feedbackFromError', () => {
  it('sem internet → amarelo e NÃO conta como bloqueado', () => {
    expect(feedbackFromError(new ApiError(0, 'Sem conexão'))).toMatchObject({
      tone: 'warning',
      title: 'Sem conexão',
      outcome: 'not_counted',
    });
  });

  it('400 (código fora do formato) → vermelho "Código inválido"', () => {
    expect(feedbackFromError(new ApiError(400, 'code must be...'))).toMatchObject({
      tone: 'danger',
      title: 'Código inválido',
      outcome: 'denied',
    });
  });

  it('403 → avisa que o usuário não é operador', () => {
    expect(feedbackFromError(new ApiError(403, 'Forbidden')).title).toBe('Sem permissão');
  });

  it('erro desconhecido → amarelo genérico', () => {
    expect(feedbackFromError(new Error('boom'))).toMatchObject({
      tone: 'warning',
      outcome: 'not_counted',
    });
  });
});

describe('formatUsedAt', () => {
  it('formata com dois dígitos', () => {
    expect(formatUsedAt(new Date(2026, 9, 3, 9, 5).toISOString(), NOW)).toBe('09:05');
  });
});
