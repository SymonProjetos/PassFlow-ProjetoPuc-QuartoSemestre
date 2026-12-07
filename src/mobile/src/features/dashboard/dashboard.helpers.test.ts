import { ApiError } from '@/services/api';
import type { EventDashboardData } from '@/services/dashboard';
import type { EventSummary } from '@/services/events';
import {
  computeDashboardMetrics,
  computeNetRevenueCents,
  filterActiveEventsByQuery,
  formatCount,
  formatEventScheduleMeta,
  formatRelativeActivityTime,
  getActiveEvents,
  getDashboardErrorMessage,
  getEventStatusBadge,
  isEventActive,
  selectDefaultActiveEvent,
} from './dashboard.helpers';

const NOW = new Date('2026-11-25T20:00:00.000Z').getTime(); // 17:00 BRT (America/Sao_Paulo)

function makeEvent(overrides: Partial<EventSummary> = {}): EventSummary {
  return {
    id: 'evt-1',
    title: 'Festival de Verão 2027',
    category: 'Festivais',
    kind: 'sectored',
    startsAt: '2026-11-25T19:00:00.000Z', // Hoje, 16:00 BRT (em andamento às 17:00)
    status: 'published',
    venue: { name: 'Parque Olímpico', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [
      { id: 'sec-1', name: 'Pista Premium', capacity: 1200, priceCents: 6000 },
      { id: 'sec-2', name: 'Camarote', capacity: 500, priceCents: 10000 },
      { id: 'sec-3', name: 'Pista Comum', capacity: 800, priceCents: 3000 },
    ],
    ...overrides,
  };
}

describe('dashboard.helpers (RF-119)', () => {
  describe('isEventActive e getActiveEvents', () => {
    it('exclui eventos que já passaram, rascunhos, cancelados e encerrados', () => {
      const yesterday = makeEvent({
        id: 'past',
        title: 'Show Passado',
        startsAt: '2026-11-24T22:00:00.000Z',
      });
      const endedToday = makeEvent({
        id: 'ended-today',
        title: 'Matinê Encerrada',
        startsAt: '2026-11-25T13:00:00.000Z',
        endsAt: '2026-11-25T18:00:00.000Z',
      });
      const draft = makeEvent({ id: 'draft', status: 'draft', startsAt: '2026-12-01T20:00:00.000Z' });
      const cancelled = makeEvent({
        id: 'cancelled',
        status: 'cancelled',
        startsAt: '2026-12-01T20:00:00.000Z',
      });
      const finished = makeEvent({
        id: 'finished',
        status: 'finished',
        startsAt: '2026-12-01T20:00:00.000Z',
      });

      const ongoingToday = makeEvent({
        id: 'ongoing',
        title: 'Festival de Verão 2027',
        startsAt: '2026-11-25T19:00:00.000Z', // Hoje 16:00 BRT
      });
      const laterToday = makeEvent({
        id: 'later-today',
        title: 'O Auto da Compadecida',
        startsAt: '2026-11-25T23:00:00.000Z', // Hoje 20:00 BRT
      });
      const nextWeek = makeEvent({
        id: 'future',
        title: 'Show de MPB',
        startsAt: '2026-12-02T22:00:00.000Z',
      });

      expect(isEventActive(yesterday, NOW)).toBe(false);
      expect(isEventActive(endedToday, NOW)).toBe(false);
      expect(isEventActive(draft, NOW)).toBe(false);
      expect(isEventActive(cancelled, NOW)).toBe(false);
      expect(isEventActive(finished, NOW)).toBe(false);
      expect(isEventActive(ongoingToday, NOW)).toBe(true);

      const ordered = getActiveEvents(
        [nextWeek, yesterday, laterToday, draft, endedToday, ongoingToday, cancelled, finished],
        NOW,
      );
      expect(ordered.map((e) => e.id)).toEqual(['ongoing', 'later-today', 'future']);
    });

    it('seleciona o evento do dia ou o mais próximo por padrão e respeita preferência ativa', () => {
      const ev1 = makeEvent({ id: 'evt-1', startsAt: '2026-11-25T19:00:00.000Z' });
      const ev2 = makeEvent({ id: 'evt-2', startsAt: '2026-12-01T22:00:00.000Z' });

      expect(selectDefaultActiveEvent([ev1, ev2])?.id).toBe('evt-1');
      expect(selectDefaultActiveEvent([ev1, ev2], 'evt-2')?.id).toBe('evt-2');
      expect(selectDefaultActiveEvent([ev1, ev2], 'inexistente')?.id).toBe('evt-1');
      expect(selectDefaultActiveEvent([])).toBeNull();
    });
  });

  describe('filterActiveEventsByQuery', () => {
    it('filtra eventos sem diferenciar acentos ou maiúsculas', () => {
      const events = [
        makeEvent({ id: '1', title: 'Festival de Verão 2027', venue: { name: 'Arena', city: 'Rio de Janeiro' } }),
        makeEvent({ id: '2', title: 'O Auto da Compadecida', venue: { name: 'Teatro', city: 'São Paulo' } }),
      ];

      expect(filterActiveEventsByQuery(events, 'verao').map((e) => e.id)).toEqual(['1']);
      expect(filterActiveEventsByQuery(events, 'sao paulo').map((e) => e.id)).toEqual(['2']);
      expect(filterActiveEventsByQuery(events, '  ').map((e) => e.id)).toEqual(['1', '2']);
    });
  });

  describe('formatação de rótulos e agenda', () => {
    it('formata local e horário em America/Sao_Paulo e status do evento', () => {
      const ongoing = makeEvent({ startsAt: '2026-11-25T19:00:00.000Z' });
      const todayFuture = makeEvent({ startsAt: '2026-11-25T23:00:00.000Z' });
      const tomorrow = makeEvent({ startsAt: '2026-11-26T21:00:00.000Z' });
      const future = makeEvent({ startsAt: '2026-12-10T22:30:00.000Z' });

      expect(getEventStatusBadge(ongoing, NOW)).toBe('Em Andamento');
      expect(getEventStatusBadge(todayFuture, NOW)).toBe('Hoje');
      expect(getEventStatusBadge(future, NOW)).toBe('Em Breve');

      expect(formatEventScheduleMeta(ongoing, NOW)).toBe('Rio de Janeiro, RJ - Hoje, 16:00');
      expect(formatEventScheduleMeta(tomorrow, NOW)).toBe('Rio de Janeiro, RJ - Amanhã, 18:00');
      expect(formatEventScheduleMeta(future, NOW)).toBe('Rio de Janeiro, RJ - 10/12, 19:30');
    });

    it('formata contadores e tempos relativos da portaria', () => {
      expect(formatCount(2140)).toBe('2.140');
      expect(formatCount(-5)).toBe('0');

      expect(formatRelativeActivityTime('2026-11-25T19:59:30.000Z', NOW)).toBe('Agora');
      expect(formatRelativeActivityTime('2026-11-25T19:58:00.000Z', NOW)).toBe('Há 2 min');
      expect(formatRelativeActivityTime('2026-11-25T18:00:00.000Z', NOW)).toBe('Há 2 h');
    });
  });

  describe('computeDashboardMetrics e receita líquida', () => {
    it('calcula indicadores, receita líquida com taxas/reembolsos e lotação por setor', () => {
      const event = makeEvent();
      const dashboard: EventDashboardData = {
        eventId: 'evt-1',
        sales: [
          { sectorId: 'sec-1', sold: 1180, revenueCents: 6000000 },
          { sectorId: 'sec-2', sold: 470, revenueCents: 3500000 },
          { sectorId: 'sec-3', sold: 700, revenueCents: 2100000 },
        ],
        attendance: {
          issued: 2350,
          checkedIn: 2140,
          occupancyRate: 91.06,
          timeseries: [],
          bySector: [
            { sectorId: 'sec-1', issued: 1180, checkedIn: 1110 },
            { sectorId: 'sec-2', issued: 470, checkedIn: 430 },
            { sectorId: 'sec-3', issued: 700, checkedIn: 600 },
          ],
        },
        financial: {
          dailySales: [
            {
              date: '2026-11-25',
              sold: 2350,
              revenueCents: 11600000,
              saleOrders: 100,
              processingFeesCents: 300000,
              feeOrders: 100,
            },
          ],
          dailyPaymentMethods: [],
          dailySectorSales: [],
          dailyRefunds: [{ date: '2026-11-25', refundedOrders: 1, refundedCents: 60000 }],
          dailyPendingReservations: [],
        },
      };

      const metrics = computeDashboardMetrics(event, dashboard);
      expect(metrics.checkedIn).toBe(2140);
      expect(metrics.issued).toBe(2350);
      expect(metrics.occupancyPercent).toBe(91);
      expect(metrics.totalSold).toBe(2350);
      expect(metrics.totalCapacity).toBe(2500);
      expect(metrics.remainingTickets).toBe(150);
      expect(metrics.remainingLabel).toBe('150 restantes');
      expect(metrics.netRevenueCents).toBe(11240000);
      expect(metrics.salesStatusLabel).toBe('Vendas ativas');
      expect(metrics.sectors).toEqual([
        { id: 'sec-1', name: 'Pista Premium', present: 1110, sold: 1180, percent: 94 },
        { id: 'sec-2', name: 'Camarote', present: 430, sold: 470, percent: 91 },
        { id: 'sec-3', name: 'Pista Comum', present: 600, sold: 700, percent: 86 },
      ]);
    });

    it('evita NaN quando não há vendas nem check-ins e usa fallback de nome do setor', () => {
      const event = makeEvent();
      const emptyDashboard: EventDashboardData = {
        eventId: 'evt-1',
        sales: [{ sectorId: 'sec-extra', sold: 10, revenueCents: 50000 }],
        attendance: {
          issued: 0,
          checkedIn: 0,
          occupancyRate: 0,
          timeseries: [],
        },
      };

      expect(computeNetRevenueCents(emptyDashboard)).toBe(50000);
      const metrics = computeDashboardMetrics(event, emptyDashboard);
      expect(metrics.occupancyPercent).toBe(0);
      expect(metrics.sectors.find((s) => s.id === 'sec-extra')?.name).toBe('Setor (sec-extra)');
      expect(metrics.sectors.every((s) => Number.isFinite(s.percent))).toBe(true);
    });
  });

  describe('getDashboardErrorMessage', () => {
    it('traduz erro 502 do gateway para mensagem amigável', () => {
      expect(getDashboardErrorMessage(new ApiError(502, 'Bad Gateway'))).toBe(
        'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.',
      );
      expect(getDashboardErrorMessage(new ApiError(500, 'Erro interno'))).toBe('Erro interno');
    });
  });
});
