import { resolveEventImageUrl, type EventSummary } from '@/services/events';
import {
  filterEventsClientSide,
  formatEventLocation,
  formatVenueFullAddress,
  getEventModeLabel,
  getStartOfTodaySaoPauloIso,
  getStartingPriceCents,
  isCatalogEventActive,
  parseFilterDateToIso,
} from './catalog.helpers';

const FIXED_NOW = new Date('2026-11-28T15:00:00-03:00').getTime();

const BASE_EVENT: EventSummary = {
  id: 'e1',
  title: 'Festival de Verão',
  category: 'Festivais',
  kind: 'sectored',
  startsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  venue: {
    name: 'Parque Olímpico',
    city: 'Rio de Janeiro',
    state: 'RJ',
    address: 'Av. Embaixador Abelardo Bueno',
    number: '3401',
    complement: 'Barra da Tijuca',
    cep: '22775-040',
  },
  sectors: [
    { id: 's1', name: 'Pista', capacity: 100, priceCents: 15000 },
    { id: 's2', name: 'Camarote', capacity: 50, priceCents: 45000 },
  ],
};

describe('helpers do catálogo e detalhes (RF-107 / RF-108)', () => {
  it('calcula o menor preço entre setores e trata lista vazia', () => {
    expect(getStartingPriceCents(BASE_EVENT)).toBe(15000);
    expect(getStartingPriceCents({ sectors: [] })).toBeNull();
  });

  it('classifica a modalidade corretamente', () => {
    expect(getEventModeLabel(BASE_EVENT)).toBe('Múltiplos setores');
    expect(
      getEventModeLabel({ kind: 'sectored', sectors: [BASE_EVENT.sectors[0]] }),
    ).toBe('Setor único');
    expect(
      getEventModeLabel({ kind: 'seated', sectors: BASE_EVENT.sectors }),
    ).toBe('Lugar marcado');
  });

  it('formata local resumido e endereço completo', () => {
    expect(formatEventLocation(BASE_EVENT.venue)).toBe('Rio de Janeiro, RJ');
    expect(formatVenueFullAddress(BASE_EVENT.venue)).toBe(
      'Parque Olímpico · Av. Embaixador Abelardo Bueno, 3401 - Barra da Tijuca · Rio de Janeiro, RJ · CEP 22775-040',
    );
  });

  it('filtra gratuitos e modalidade no cliente', () => {
    const freeEvent: EventSummary = {
      ...BASE_EVENT,
      id: 'e2',
      sectors: [{ id: 's3', name: 'Entrada', capacity: 200, priceCents: 0 }],
    };
    const seatedEvent: EventSummary = {
      ...BASE_EVENT,
      id: 'e3',
      kind: 'seated',
    };
    const list = [BASE_EVENT, freeEvent, seatedEvent];

    expect(filterEventsClientSide(list, { freeOnly: true }).map((e) => e.id)).toEqual(['e2']);
    expect(filterEventsClientSide(list, { mode: 'seated' }).map((e) => e.id)).toEqual(['e3']);
    expect(filterEventsClientSide(list, { mode: 'single' }).map((e) => e.id)).toEqual(['e2']);
    expect(filterEventsClientSide(list, { mode: 'sectored' }).map((e) => e.id)).toEqual(['e1']);
  });

  it('resolve URLs relativas e absolutas de imagem do evento', () => {
    expect(resolveEventImageUrl(null)).toBeNull();
    expect(resolveEventImageUrl('https://cdn.passflow.app/img.png')).toBe(
      'https://cdn.passflow.app/img.png',
    );
    expect(resolveEventImageUrl('/events/e1/image')).toBe(
      'http://localhost:3000/api/v1/events/e1/image',
    );
    expect(resolveEventImageUrl('/api/v1/events/e1/image')).toBe(
      'http://localhost:3000/api/v1/events/e1/image',
    );
  });

  it('converte data de filtro DD/MM/AAAA para ISO 8601', () => {
    expect(parseFilterDateToIso('15/01/2027', false)).toBe('2027-01-15T00:00:00.000Z');
    expect(parseFilterDateToIso('15/01/2027', true)).toBe('2027-01-15T23:59:59.999Z');
    expect(parseFilterDateToIso('data-invalida')).toBeUndefined();
  });

  it('calcula início do dia em São Paulo e oculta eventos passados ou encerrados', () => {
    expect(getStartOfTodaySaoPauloIso(FIXED_NOW)).toBe('2026-11-28T03:00:00.000Z');

    expect(isCatalogEventActive({ startsAt: '2026-11-29T18:00:00-03:00' }, FIXED_NOW)).toBe(true);
    expect(isCatalogEventActive({ startsAt: '2026-11-28T10:00:00-03:00' }, FIXED_NOW)).toBe(true);
    expect(isCatalogEventActive({ startsAt: '2026-11-28', status: 'published' }, FIXED_NOW)).toBe(true);
    expect(isCatalogEventActive({ startsAt: '2026-11-27', status: 'published' }, FIXED_NOW)).toBe(false);
    expect(
      isCatalogEventActive(
        { startsAt: '2026-11-28T10:00:00-03:00', endsAt: '2026-11-28T14:00:00-03:00' },
        FIXED_NOW,
      ),
    ).toBe(false);
    expect(isCatalogEventActive({ startsAt: '2026-11-27T20:00:00-03:00' }, FIXED_NOW)).toBe(false);
    expect(
      isCatalogEventActive({ startsAt: '2026-11-30T20:00:00-03:00', status: 'finished' }, FIXED_NOW),
    ).toBe(false);

    const pastEvent: EventSummary = {
      ...BASE_EVENT,
      id: 'e-past',
      startsAt: '2026-11-20T20:00:00-03:00',
    };
    const futureEvent: EventSummary = {
      ...BASE_EVENT,
      id: 'e-future',
      startsAt: '2026-12-05T20:00:00-03:00',
    };
    expect(
      filterEventsClientSide([pastEvent, futureEvent], { now: FIXED_NOW }).map((e) => e.id),
    ).toEqual(['e-future']);
  });
});
