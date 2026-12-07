import {
  getEventExpirationMs,
  getSaoPauloDateKey,
  getStartOfTodaySaoPauloIso,
  isEventEnded,
  isPublicEventActive,
} from '../event-date.helper';

const FIXED_NOW = new Date('2026-11-28T15:00:00-03:00').getTime();

describe('event-date.helper', () => {
  test('gera chave de data YYYY-MM-DD e início do dia no fuso de São Paulo', () => {
    expect(getSaoPauloDateKey(new Date(FIXED_NOW))).toBe('2026-11-28');
    expect(getStartOfTodaySaoPauloIso(FIXED_NOW)).toBe('2026-11-28T03:00:00.000Z');
  });

  test('identifica corretamente eventos ativos e passados', () => {
    expect(isPublicEventActive({ startsAt: '2026-11-29T20:00:00-03:00' }, FIXED_NOW)).toBe(true);
    expect(isPublicEventActive({ startsAt: '2026-11-28T10:00:00-03:00' }, FIXED_NOW)).toBe(true);
    expect(isPublicEventActive({ date: '2026-11-28' }, FIXED_NOW)).toBe(true);
    expect(isPublicEventActive({ date: '2026-11-29' }, FIXED_NOW)).toBe(true);

    expect(isPublicEventActive({ date: '2026-11-27' }, FIXED_NOW)).toBe(false);
    expect(isPublicEventActive({ startsAt: '2026-11-27T22:00:00-03:00' }, FIXED_NOW)).toBe(false);
    expect(
      isPublicEventActive(
        { startsAt: '2026-11-28T10:00:00-03:00', endsAt: '2026-11-28T14:00:00-03:00' },
        FIXED_NOW,
      ),
    ).toBe(false);
    expect(
      isPublicEventActive({ startsAt: '2026-11-30T20:00:00-03:00', status: 'finished' }, FIXED_NOW),
    ).toBe(false);
    expect(
      isPublicEventActive({ startsAt: '2026-11-30T20:00:00-03:00', status: 'cancelled' }, FIXED_NOW),
    ).toBe(false);
    expect(
      isPublicEventActive({ startsAt: '2026-11-30T20:00:00-03:00', status: 'draft' }, FIXED_NOW),
    ).toBe(false);
  });

  test('calcula expiração e detecta evento encerrado para ingressos', () => {
    expect(
      getEventExpirationMs({
        startsAt: '2026-11-28T10:00:00-03:00',
        endsAt: '2026-11-28T14:00:00-03:00',
      }),
    ).toBe(Date.parse('2026-11-28T14:00:00-03:00'));
    expect(getEventExpirationMs({ startsAt: '2026-11-28T10:00:00-03:00' })).toBe(
      Date.parse('2026-11-29T00:00:00.000-03:00'),
    );

    expect(
      isEventEnded(
        { startsAt: '2026-11-28T10:00:00-03:00', endsAt: '2026-11-28T14:00:00-03:00' },
        FIXED_NOW,
      ),
    ).toBe(true);
    expect(
      isEventEnded(
        { startsAt: '2026-11-28T10:00:00-03:00', endsAt: '2026-11-28T18:00:00-03:00' },
        FIXED_NOW,
      ),
    ).toBe(false);
    expect(isEventEnded({ startsAt: '2026-11-27T20:00:00-03:00' }, FIXED_NOW)).toBe(true);
    expect(isEventEnded({ startsAt: '2026-11-28T10:00:00-03:00' }, FIXED_NOW)).toBe(false);
    expect(isEventEnded({ startsAt: '2026-12-01T20:00:00-03:00', status: 'finished' }, FIXED_NOW)).toBe(
      true,
    );
    expect(isEventEnded(null, FIXED_NOW)).toBe(false);
  });
});
