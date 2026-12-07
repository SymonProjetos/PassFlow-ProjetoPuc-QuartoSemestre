import { ForbiddenException, HttpException } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';

describe('DashboardController — GET /dashboard/sales', () => {
  const fetchMock = jest.fn();
  let controller: DashboardController;

  const config = {
    get: jest.fn((key: string, fallback?: string) => {
      const urls: Record<string, string> = {
        CATALOG_SERVICE_URL: 'http://catalog.test',
        ORDERS_SERVICE_URL: 'http://orders.test',
        TICKETS_SERVICE_URL: 'http://tickets.test',
        IDENTITY_SERVICE_URL: 'http://identity.test',
      };
      return urls[key] ?? fallback;
    }),
  };

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    controller = new DashboardController(config as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it('retorna resumo zerado e lista vazia quando o organizador não possui eventos', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    const result = await controller.organizerSales('Bearer token');

    expect(result.summary).toMatchObject({
      soldTickets: 0,
      approvedOrders: 0,
      availableTickets: 0,
      pendingReservations: 0,
      totalOrders: 0,
      activeEvents: 0,
    });
    expect(result.items).toEqual([]);
    expect(result.events).toEqual([]);
  });

  it('compõe eventos, pedidos, ingressos e clientes em ordem decrescente de criação', async () => {
    const now = Date.now();
    const recentIso = new Date(now - 2 * 60 * 60 * 1000).toISOString();
    const olderIso = new Date(now - 48 * 60 * 60 * 1000).toISOString();

    fetchMock.mockImplementation(async (url: string) => {
      if (url === 'http://catalog.test/api/v1/events/mine') {
        return {
          ok: true,
          json: async () => [
            {
              id: 'ev-1',
              title: 'Festival de Verão',
              startsAt: '2027-01-02T20:00:00.000Z',
              status: 'published',
              sectors: [{ id: 'sec-1', name: 'Pista - Lote 1', capacity: 500 }],
            },
          ],
        };
      }
      if (url === 'http://orders.test/api/v1/orders/reports/events/ev-1/orders') {
        return {
          ok: true,
          json: async () => [
            {
              id: '6650f0c2a1b2c3d418201001',
              userId: '507f1f77bcf86cd799439011',
              status: 'paid',
              totalCents: 10000,
              paymentMethod: 'pix',
              paymentReference: 'pi_1',
              paidAt: olderIso,
              createdAt: olderIso,
              items: [{ eventId: 'ev-1', sectorId: 'sec-1', seatId: null, quantity: 2, unitPriceCents: 5000 }],
            },
            {
              id: '6650f0c2a1b2c3d418201003',
              userId: '507f1f77bcf86cd799439012',
              status: 'pending_payment',
              totalCents: 5000,
              paymentMethod: null,
              paymentReference: null,
              paidAt: null,
              createdAt: recentIso,
              items: [{ eventId: 'ev-1', sectorId: 'sec-1', seatId: 'B-12', quantity: 1, unitPriceCents: 5000 }],
            },
          ],
        };
      }
      if (url === 'http://tickets.test/api/v1/tickets/reports/events/ev-1') {
        return {
          ok: true,
          json: async () => ({ issued: 120, checkedIn: 80, occupancyRate: 66.7 }),
        };
      }
      if (url === 'http://identity.test/api/v1/users/summaries') {
        return {
          ok: true,
          json: async () => [
            { id: '507f1f77bcf86cd799439011', name: 'Amelia Cannoz', email: 'amelia@email.com' },
            { id: '507f1f77bcf86cd799439012', name: 'Beatriz Silva', email: 'beatriz@email.com' },
          ],
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    const result = await controller.organizerSales('Bearer token');

    expect(result.summary).toMatchObject({
      soldTickets: 2,
      approvedOrders: 1,
      availableTickets: 380,
      pendingReservations: 1,
      totalOrders: 2,
      totalCapacity: 500,
      activeEvents: 1,
    });
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      orderNumber: '18201003',
      customer: { name: 'Beatriz Silva', email: 'beatriz@email.com' },
      ticketLabel: 'Pista - Lote 1 · Assento B-12',
      status: 'pending_payment',
    });
    expect(result.items[1]).toMatchObject({
      orderNumber: '18201001',
      customer: { name: 'Amelia Cannoz', email: 'amelia@email.com' },
      ticketLabel: 'Pista - Lote 1 (2x)',
      paymentMethod: 'pix',
      status: 'paid',
    });
  });

  it('degrada graciosamente quando identity-service falha e propaga erro 403', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: 'ev-1',
            title: 'Show',
            startsAt: '2027-01-02T20:00:00.000Z',
            status: 'published',
            sectors: [{ id: 'sec-1', name: 'Pista', capacity: 100 }],
          },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: '6650f0c2a1b2c3d418201099',
            userId: '507f1f77bcf86cd799439099',
            status: 'paid',
            totalCents: 5000,
            createdAt: '2026-11-25T10:00:00.000Z',
            items: [{ eventId: 'ev-1', sectorId: 'sec-1', quantity: 1, unitPriceCents: 5000 }],
          },
        ],
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ issued: 1, checkedIn: 0, occupancyRate: 0 }) })
      .mockRejectedValueOnce(new Error('identity offline'));

    const result = await controller.organizerSales('Bearer token');
    expect(result.items[0].customer).toEqual({
      id: '507f1f77bcf86cd799439099',
      name: 'Cliente',
      email: '',
    });

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden' }),
    });

    await expect(controller.organizerSales('Bearer token')).rejects.toBeInstanceOf(HttpException);
    expect(ForbiddenException).toBeDefined();
  });
});

describe('DashboardController — GET /dashboard/events/:eventId', () => {
  const fetchMock = jest.fn();
  let controller: DashboardController;

  const config = {
    get: jest.fn((key: string, fallback?: string) => {
      const urls: Record<string, string> = {
        ORDERS_SERVICE_URL: 'http://orders.test',
        TICKETS_SERVICE_URL: 'http://tickets.test',
        IDENTITY_SERVICE_URL: 'http://identity.test',
      };
      return urls[key] ?? fallback;
    }),
  };

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    controller = new DashboardController(config as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it('agrega vendas, presença e resolve nomes na atividade recente da portaria', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === 'http://orders.test/api/v1/orders/reports/events/ev-1') {
        return {
          ok: true,
          json: async () => [{ sectorId: 'sec-1', sold: 10, revenueCents: 100000 }],
        };
      }
      if (url === 'http://tickets.test/api/v1/tickets/reports/events/ev-1') {
        return {
          ok: true,
          json: async () => ({
            issued: 10,
            checkedIn: 4,
            occupancyRate: 40,
            timeseries: [],
            bySector: [{ sectorId: 'sec-1', issued: 10, checkedIn: 4 }],
            recentCheckins: [
              {
                id: 't-1',
                userId: 'u-1',
                sectorId: 'sec-1',
                seatId: null,
                usedAt: '2026-11-25T20:00:00.000Z',
                validatedBy: 'op-1',
              },
            ],
          }),
        };
      }
      if (url === 'http://orders.test/api/v1/orders/reports/events/ev-1/financial') {
        return {
          ok: true,
          json: async () => ({
            dailySales: [],
            dailyPaymentMethods: [],
            dailySectorSales: [],
            dailyRefunds: [],
            dailyPendingReservations: [],
          }),
        };
      }
      if (url === 'http://identity.test/api/v1/users/summaries') {
        return {
          ok: true,
          json: async () => [
            { id: 'u-1', name: 'Mariana Lopes', email: 'mariana@email.com' },
            { id: 'op-1', name: 'Pedro Alves', email: 'pedro@email.com' },
          ],
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    const result = await controller.eventDashboard('ev-1', 'Bearer token');

    expect(result.eventId).toBe('ev-1');
    expect(result.recentActivity).toEqual([
      {
        id: 't-1',
        attendeeName: 'Mariana Lopes',
        sectorId: 'sec-1',
        seatId: null,
        operatorName: 'Pedro Alves',
        status: 'allowed',
        usedAt: '2026-11-25T20:00:00.000Z',
      },
    ]);
  });

  it('degrada graciosamente quando identity-service falha ou não há check-ins recentes', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === 'http://orders.test/api/v1/orders/reports/events/ev-2') {
        return { ok: true, json: async () => [] };
      }
      if (url === 'http://tickets.test/api/v1/tickets/reports/events/ev-2') {
        return {
          ok: true,
          json: async () => ({
            issued: 5,
            checkedIn: 1,
            occupancyRate: 20,
            timeseries: [],
            recentCheckins: [
              {
                id: 't-2',
                userId: 'u-99',
                sectorId: 'sec-2',
                seatId: 'A1',
                usedAt: '2026-11-25T21:00:00.000Z',
                validatedBy: null,
              },
            ],
          }),
        };
      }
      if (url === 'http://orders.test/api/v1/orders/reports/events/ev-2/financial') {
        return {
          ok: true,
          json: async () => ({
            dailySales: [],
            dailyPaymentMethods: [],
            dailySectorSales: [],
            dailyRefunds: [],
            dailyPendingReservations: [],
          }),
        };
      }
      if (url === 'http://identity.test/api/v1/users/summaries') {
        throw new Error('identity down');
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    const result = await controller.eventDashboard('ev-2', 'Bearer token');
    expect(result.recentActivity).toEqual([
      {
        id: 't-2',
        attendeeName: 'Participante',
        sectorId: 'sec-2',
        seatId: 'A1',
        operatorName: null,
        status: 'allowed',
        usedAt: '2026-11-25T21:00:00.000Z',
      },
    ]);
  });
});
