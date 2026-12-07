import {
  eventStatusLabel,
  formatClockTime,
  formatCountdown,
  formatCurrency,
  formatDate,
  formatShortDate,
  formatTicketCode,
  formatTicketDateParts,
  getTicketEventExpirationMs,
  isEventUpcoming,
  isTicketActive,
  isTicketEventEnded,
  orderStatusLabel,
  remainingSeconds,
  ticketStatusLabel,
} from './format';

describe('formatação do checkout e carteira', () => {
  it('formata valores monetários em reais', () => {
    expect(formatCurrency(12345)).toMatch(/R\$\s*123,45/);
    expect(formatCurrency(0)).toMatch(/R\$\s*0,00/);
  });

  it('formata datas e horários consistentemente em America/Sao_Paulo', () => {
    // 2027-01-15T21:00:00.000Z corresponde a 18:00 em America/Sao_Paulo (-03:00)
    const formatted = formatDate('2027-01-15T21:00:00.000Z');
    expect(formatted).toContain('18:00');
    expect(formatShortDate('2027-01-15T21:00:00.000Z')).toMatch(/15 de jan de 2027/i);
    expect(formatClockTime(new Date('2027-01-15T21:05:09.000Z'))).toBe('18:05:09');

    const parts = formatTicketDateParts('2027-01-15T21:00:00.000Z');
    expect(parts).toEqual({
      month: 'JAN',
      day: '15',
      year: '2027',
      time: '18:00',
    });
  });

  it('formata o código do ingresso em blocos separados por hífen', () => {
    expect(formatTicketCode('A1B2C3D4E5F6')).toBe('A1B2 - C3D4 - E5F6');
  });

  it('traduz status de ingresso, pedido e evento para português', () => {
    expect(ticketStatusLabel('valid')).toBe('Válido');
    expect(ticketStatusLabel('used')).toBe('Utilizado');
    expect(ticketStatusLabel('cancelled')).toBe('Cancelado');

    expect(orderStatusLabel('paid')).toBe('Pago');
    expect(orderStatusLabel('pending_payment')).toBe('Aguardando pagamento');
    expect(orderStatusLabel('cancelled')).toBe('Cancelado');
    expect(orderStatusLabel('refunded')).toBe('Reembolsado');

    expect(eventStatusLabel('draft')).toBe('Rascunho');
    expect(eventStatusLabel('published')).toBe('Publicado');
    expect(eventStatusLabel('cancelled')).toBe('Cancelado');
    expect(eventStatusLabel('finished')).toBe('Encerrado');
  });

  it('formata a contagem regressiva sem perder zeros à esquerda', () => {
    expect(formatCountdown(600)).toBe('10:00');
    expect(formatCountdown(9)).toBe('00:09');
  });

  it('calcula o tempo restante sem retornar valores negativos', () => {
    expect(remainingSeconds('2026-01-01T00:01:00.000Z', Date.parse('2026-01-01T00:00:00.000Z'))).toBe(60);
    expect(remainingSeconds('2026-01-01T00:00:00.000Z', Date.parse('2026-01-01T00:01:00.000Z'))).toBe(0);
  });

  it('classifica eventos futuros e passados usando o relógio fornecido', () => {
    const now = Date.parse('2026-01-01T00:00:00.000Z');
    expect(isEventUpcoming('2026-01-02T00:00:00.000Z', now)).toBe(true);
    expect(isEventUpcoming('2025-12-31T23:59:00.000Z', now)).toBe(false);
  });

  it('calcula expiração e detecta ingresso encerrado após endsAt ou fim do dia', () => {
    const now = Date.parse('2026-11-28T18:00:00-03:00');
    expect(
      getTicketEventExpirationMs({ startsAt: '2026-11-28T14:00:00-03:00', endsAt: '2026-11-28T17:59:00-03:00' }),
    ).toBe(Date.parse('2026-11-28T17:59:00-03:00'));
    expect(
      getTicketEventExpirationMs({ startsAt: '2026-11-28T14:00:00-03:00' }),
    ).toBe(Date.parse('2026-11-29T00:00:00.000-03:00'));

    expect(
      isTicketEventEnded({ startsAt: '2026-11-28T14:00:00-03:00', endsAt: '2026-11-28T17:59:00-03:00' }, now),
    ).toBe(true);
    expect(
      isTicketEventEnded({ startsAt: '2026-11-28T14:00:00-03:00', endsAt: '2026-11-28T19:00:00-03:00' }, now),
    ).toBe(false);
    expect(isTicketEventEnded({ startsAt: '2026-11-27T20:00:00-03:00' }, now)).toBe(true);
    expect(isTicketEventEnded({ startsAt: '2026-11-28T14:00:00-03:00' }, now)).toBe(false);
    expect(isTicketEventEnded({ startsAt: '2026-12-01T20:00:00-03:00', status: 'finished' }, now)).toBe(true);
    expect(isTicketEventEnded({ startsAt: '2026-12-01T20:00:00-03:00', status: 'cancelled' }, now)).toBe(true);
    expect(isTicketEventEnded(null, now)).toBe(false);

    expect(
      isTicketActive(
        { status: 'valid' },
        { startsAt: '2026-11-28T14:00:00-03:00', endsAt: '2026-11-28T17:59:00-03:00' },
        now,
      ),
    ).toBe(false);
    expect(
      isTicketActive(
        { status: 'valid' },
        { startsAt: '2026-11-28T14:00:00-03:00', endsAt: '2026-11-28T19:00:00-03:00' },
        now,
      ),
    ).toBe(true);
  });
});
