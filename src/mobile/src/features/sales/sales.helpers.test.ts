import { ApiError } from '@/services/api';
import type { EventDashboardData, SaleOrderRecord } from '@/services/dashboard';
import type { EventSummary } from '@/services/events';
import {
  computeEventSalesMetrics,
  filterSalesOrders,
  formatOrderSubtitle,
  getSalesErrorMessage,
  groupOrdersByDay,
  paymentMethodLabel,
  selectSalesEvents,
} from './sales.helpers';

const NOW = new Date('2026-11-28T15:00:00-03:00').getTime();

function makeEvent(overrides: Partial<EventSummary> = {}): EventSummary {
  return {
    id: 'evt-1',
    title: 'Festival de Verão 2027',
    category: 'Festivais',
    kind: 'sectored',
    startsAt: '2026-11-29T18:00:00-03:00',
    status: 'published',
    salesEnabled: true,
    venue: { name: 'Parque Olímpico', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [
      { id: 'sec-1', name: 'Pista Premium', capacity: 1500, priceCents: 13200 },
      { id: 'sec-2', name: 'Camarote', capacity: 1000, priceCents: 24750 },
    ],
    ...overrides,
  };
}

function makeOrder(overrides: Partial<SaleOrderRecord> = {}): SaleOrderRecord {
  return {
    id: 'ord-00000001',
    orderNumber: '00000001',
    customer: {
      id: 'usr-1',
      name: 'Amelia Cannoz',
      email: 'amelia@example.com',
    },
    event: {
      id: 'evt-1',
      title: 'Festival de Verão 2027',
      startsAt: '2026-11-29T18:00:00-03:00',
      status: 'published',
    },
    items: [
      {
        sectorId: 'sec-1',
        sectorName: 'Pista Premium',
        seatId: null,
        quantity: 2,
        unitPriceCents: 13200,
      },
    ],
    ticketLabel: 'Pista Premium',
    quantity: 2,
    totalCents: 26400,
    paymentMethod: 'pix',
    paymentReference: 'PIX-123',
    status: 'paid',
    createdAt: '2026-11-28T14:00:00-03:00',
    paidAt: '2026-11-28T14:01:00-03:00',
    ...overrides,
  };
}

describe('sales.helpers', () => {
  describe('selectSalesEvents', () => {
    it('mantém apenas eventos ativos e exclui passados, encerrados, cancelados e rascunhos', () => {
      const events: EventSummary[] = [
        makeEvent({ id: 'draft', title: 'Rascunho', status: 'draft' }),
        makeEvent({
          id: 'past-date',
          title: 'Show de Ontem',
          status: 'published',
          startsAt: '2026-11-27T18:00:00-03:00',
        }),
        makeEvent({
          id: 'finished',
          title: 'Show Encerrado',
          status: 'finished',
          startsAt: '2026-12-01T18:00:00-03:00',
        }),
        makeEvent({
          id: 'cancelled',
          title: 'Show Cancelado',
          status: 'cancelled',
          startsAt: '2026-12-02T18:00:00-03:00',
        }),
        makeEvent({
          id: 'future',
          title: 'Festival Futuro',
          status: 'published',
          startsAt: '2026-12-05T18:00:00-03:00',
        }),
        makeEvent({
          id: 'ongoing',
          title: 'Evento Agora',
          status: 'published',
          startsAt: '2026-11-28T13:00:00-03:00',
          endsAt: '2026-11-28T23:00:00-03:00',
        }),
      ];

      const ordered = selectSalesEvents(events, NOW);
      expect(ordered.map((e) => e.id)).toEqual(['ongoing', 'future']);
    });
  });

  describe('computeEventSalesMetrics', () => {
    it('calcula indicadores usando dashboard e pedidos do evento', () => {
      const event = makeEvent();
      const orders: SaleOrderRecord[] = [
        makeOrder({ id: 'o1', status: 'paid', quantity: 2, totalCents: 26400 }),
        makeOrder({ id: 'o2', status: 'paid', quantity: 1, totalCents: 49500 }),
        makeOrder({ id: 'o3', status: 'pending_payment', quantity: 1, totalCents: 6600 }),
      ];
      const dashboard: EventDashboardData = {
        eventId: 'evt-1',
        sales: [
          { sectorId: 'sec-1', sold: 1500, revenueCents: 40000000 },
          { sectorId: 'sec-2', sold: 850, revenueCents: 24850000 },
        ],
        attendance: { issued: 2350, checkedIn: 0, occupancyRate: 0, timeseries: [] },
      };

      const metrics = computeEventSalesMetrics(event, orders, dashboard);
      expect(metrics.soldTickets).toBe(2350);
      expect(metrics.totalCapacity).toBe(2500);
      expect(metrics.availableTickets).toBe(150);
      expect(metrics.approvedOrders).toBe(2);
      expect(metrics.pendingReservations).toBe(1);
      expect(metrics.netRevenueCents).toBe(64850000);
      expect(metrics.salesActive).toBe(true);
      expect(metrics.salesStatusLabel).toBe('Vendas Ativas');
    });

    it('usa fallback dos pedidos quando dashboard não foi carregado', () => {
      const event = makeEvent({ salesEnabled: false });
      const orders: SaleOrderRecord[] = [
        makeOrder({ id: 'o1', status: 'paid', quantity: 3, totalCents: 30000 }),
        makeOrder({ id: 'o2', status: 'pending_payment', quantity: 2, totalCents: 15000 }),
      ];

      const metrics = computeEventSalesMetrics(event, orders, null);
      expect(metrics.soldTickets).toBe(3);
      expect(metrics.availableTickets).toBe(2497);
      expect(metrics.netRevenueCents).toBe(30000);
      expect(metrics.salesActive).toBe(false);
      expect(metrics.salesStatusLabel).toBe('Vendas Encerradas');
    });
  });

  describe('paymentMethodLabel e formatOrderSubtitle', () => {
    it('formata formas de pagamento e omite pagamento desconhecido no subtítulo', () => {
      expect(paymentMethodLabel('pix')).toBe('Pix');
      expect(paymentMethodLabel('card_credit')).toBe('Cartão de Crédito');
      expect(paymentMethodLabel('card_debit')).toBe('Cartão de Débito');
      expect(paymentMethodLabel('boleto')).toBe('Boleto');
      expect(paymentMethodLabel('unknown')).toBe('Não informado');

      expect(formatOrderSubtitle(makeOrder({ ticketLabel: 'Pista Premium', paymentMethod: 'pix' }))).toBe(
        'Pista Premium - Pix',
      );
      expect(formatOrderSubtitle(makeOrder({ ticketLabel: 'Camarote', paymentMethod: 'unknown' }))).toBe(
        'Camarote',
      );
    });
  });

  describe('filterSalesOrders', () => {
    it('filtra por texto sem acentos, status e forma de pagamento', () => {
      const orders = [
        makeOrder({
          id: 'o1',
          orderNumber: 'AA11BB22',
          customer: { id: 'u1', name: 'Lucas Andrade', email: 'lucas@mail.com' },
          ticketLabel: 'Camarote',
          paymentMethod: 'card_credit',
          status: 'paid',
        }),
        makeOrder({
          id: 'o2',
          orderNumber: 'CC33DD44',
          customer: { id: 'u2', name: 'Beatriz Silva', email: 'bia@mail.com' },
          ticketLabel: 'Pista Comum',
          paymentMethod: 'pix',
          status: 'pending_payment',
        }),
      ];

      expect(
        filterSalesOrders(orders, { query: 'cartao', status: 'all', paymentMethod: 'all' }),
      ).toHaveLength(1);
      expect(
        filterSalesOrders(orders, { query: 'cc33', status: 'pending_payment', paymentMethod: 'pix' }),
      ).toHaveLength(1);
      expect(
        filterSalesOrders(orders, { query: '', status: 'paid', paymentMethod: 'pix' }),
      ).toHaveLength(0);
    });
  });

  describe('groupOrdersByDay', () => {
    it('agrupa pedidos em HOJE, ONTEM e DD/MM/YYYY no fuso de São Paulo', () => {
      const orders = [
        makeOrder({ id: 'o1', createdAt: '2026-11-28T13:00:00-03:00' }),
        makeOrder({ id: 'o2', createdAt: '2026-11-28T10:00:00-03:00' }),
        makeOrder({ id: 'o3', createdAt: '2026-11-27T18:30:00-03:00' }),
        makeOrder({ id: 'o4', createdAt: '2026-11-24T09:00:00-03:00' }),
      ];

      const groups = groupOrdersByDay(orders, NOW);
      expect(groups.map((g) => g.label)).toEqual(['HOJE', 'ONTEM', '24/11/2026']);
      expect(groups[0].orders).toHaveLength(2);
      expect(groups[1].orders).toHaveLength(1);
      expect(groups[2].orders).toHaveLength(1);
    });
  });

  describe('getSalesErrorMessage', () => {
    it('retorna mensagem amigável para erro 502', () => {
      expect(getSalesErrorMessage(new ApiError(502, 'Bad Gateway'))).toBe(
        'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.',
      );
    });
  });
});
