import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EventOperationsClient,
  getEventExpirationMs,
  getStartOfTodaySaoPaulo,
  isEventExpired,
} from './event-operations.client';

describe('EventOperationsClient', () => {
  const client = new EventOperationsClient({ get: () => 'http://catalog.test' } as unknown as ConfigService);
  let fetchMock: jest.SpyInstance;
  beforeEach(() => { fetchMock = jest.spyOn(globalThis, 'fetch'); });
  afterEach(() => jest.restoreAllMocks());
  function response(body: unknown) { fetchMock.mockResolvedValue({ ok: true, json: async () => body } as Response); }

  it('permite operações em eventos antigos sem flags', async () => {
    response({ status: 'published' });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).resolves.toBeUndefined();
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).resolves.toBeUndefined();
  });
  it('bloqueia apenas a operação desativada', async () => {
    response({ status: 'published', salesEnabled: false, checkinEnabled: true });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).rejects.toBeInstanceOf(ConflictException);
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).resolves.toBeUndefined();
  });
  it('não permite novas reservas de rascunhos', async () => {
    response({ status: 'draft' });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).rejects.toBeInstanceOf(ConflictException);
  });
  it.each(['finished', 'cancelled'])('bloqueia vendas e check-in do evento %s mesmo sem flags', async (status) => {
    response({ status });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).rejects.toBeInstanceOf(ConflictException);
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).rejects.toBeInstanceOf(ConflictException);
  });
  it('falha de forma segura quando o catálogo está indisponível', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('bloqueia vendas e check-in quando endsAt já passou ou evento foi ontem sem endsAt', async () => {
    const pastEnd = new Date(Date.now() - 60_000).toISOString();
    response({ status: 'published', startsAt: new Date(Date.now() - 3_600_000).toISOString(), endsAt: pastEnd });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).rejects.toBeInstanceOf(ConflictException);
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).rejects.toBeInstanceOf(ConflictException);

    const yesterday = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString();
    response({ status: 'published', startsAt: yesterday });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).rejects.toBeInstanceOf(ConflictException);
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).rejects.toBeInstanceOf(ConflictException);
  });

  it('permite operações quando o evento está em andamento ou futuro', async () => {
    const futureEnd = new Date(Date.now() + 3_600_000).toISOString();
    response({ status: 'published', startsAt: new Date(Date.now() - 60_000).toISOString(), endsAt: futureEnd });
    await expect(client.assertEnabled('event-1', 'salesEnabled')).resolves.toBeUndefined();
    await expect(client.assertEnabled('event-1', 'checkinEnabled')).resolves.toBeUndefined();
  });

  it('calcula início do dia, expiração e expiração por data corretamente', () => {
    const fixedNow = Date.parse('2026-11-28T15:00:00-03:00');
    expect(getStartOfTodaySaoPaulo(fixedNow).toISOString()).toBe('2026-11-28T03:00:00.000Z');
    expect(getEventExpirationMs({ startsAt: '2026-11-28' })).toBe(
      Date.parse('2026-11-29T00:00:00.000-03:00'),
    );
    expect(
      isEventExpired(
        { status: 'published', startsAt: '2026-11-28T10:00:00-03:00', endsAt: '2026-11-28T14:00:00-03:00' },
        fixedNow,
      ),
    ).toBe(true);
    expect(
      isEventExpired({ status: 'published', startsAt: '2026-11-28T10:00:00-03:00' }, fixedNow),
    ).toBe(false);
  });
});
