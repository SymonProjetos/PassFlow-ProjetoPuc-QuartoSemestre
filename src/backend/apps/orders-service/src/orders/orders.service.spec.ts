import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { AuthUser, QUEUES, UserRole, EVENTS } from '@passflow/common';
import { PAYMENT_GATEWAY, PaymentGateway } from '../payments/payment-gateway';
import { Order, OrderStatus } from './order.schema';
import { OrdersService } from './orders.service';
import { of } from 'rxjs';

describe('OrdersService.create', () => {
  let service: OrdersService;
  const orders = {
    create: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findById: jest.fn(),
    aggregate: jest.fn(),
  };
  const paymentGateway: jest.Mocked<PaymentGateway> = {
    createCharge: jest.fn(),
    refund: jest.fn(),
  };
  const queue = { emit: jest.fn().mockReturnValue(of(true)) };
  const config = {
    getOrThrow: (key: string) =>
      ({
        INVENTORY_SERVICE_URL: 'http://inventory.test',
        CATALOG_SERVICE_URL: 'http://catalog.test',
      })[key],
  };
  const user: AuthUser = { id: 'user-1', email: 'buyer@test.com', role: UserRole.CUSTOMER };
  const reservation = {
    id: 'reservation-1',
    userId: user.id,
    eventId: 'event-1',
    status: 'pending',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    items: [{ sectorId: 'sector-1', seatId: null, quantity: 2 }],
  };
  const event = {
    id: 'event-1',
    title: 'Show PassFlow',
    status: 'published',
    sectors: [{ id: 'sector-1', priceCents: 2500, seats: [] }],
  };

  let fetchMock: jest.SpyInstance;

  beforeEach(async () => {
    jest.resetAllMocks();
    fetchMock = jest.spyOn(globalThis, 'fetch');
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getModelToken(Order.name), useValue: orders },
        { provide: PAYMENT_GATEWAY, useValue: paymentGateway },
        { provide: QUEUES.TICKETS, useValue: queue },
        { provide: QUEUES.INVENTORY, useValue: queue },
        { provide: QUEUES.NOTIFICATIONS, useValue: queue },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = moduleRef.get(OrdersService);
  });

  afterEach(() => jest.restoreAllMocks());

  it('não cria pedido para assento bloqueado pelo organizador', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...reservation, items: [{ sectorId: 'sector-1', seatId: 'A1', quantity: 1 }] }) } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...event, kind: 'seated', sectors: [{ id: 'sector-1', priceCents: 2500, seats: [{ code: 'A1', available: false }] }] }) } as Response);
    await expect(service.create({ reservationId: reservation.id }, user, 'Bearer token')).rejects.toBeInstanceOf(BadRequestException);
    expect(paymentGateway.createCharge).not.toHaveBeenCalled();
  });

  it('cria cobrança com o preço oficial do evento', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => reservation,
      } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => event } as Response);
    const order = {
      id: 'order-1',
      totalCents: 5000,
      status: OrderStatus.PENDING_PAYMENT,
      items: [{ ...reservation.items[0], eventId: event.id, unitPriceCents: 2500 }],
    };
    const paidCheckout = {
      ...order,
      paymentReference: 'mock-order-1',
      paymentUrl: 'mock://checkout',
    };
    orders.findOne.mockResolvedValue(null);
    orders.create.mockResolvedValue(order);
    paymentGateway.createCharge.mockResolvedValue({
      providerReference: 'mock-order-1',
      paymentUrl: 'mock://checkout',
    });
    orders.findOneAndUpdate.mockResolvedValue(paidCheckout);

    await expect(
      service.create({ reservationId: reservation.id }, user, 'Bearer token'),
    ).resolves.toBe(paidCheckout);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `http://inventory.test/api/v1/reservations/${reservation.id}`,
      { headers: { authorization: 'Bearer token' } },
    );
    expect(orders.create).toHaveBeenCalledWith(
      expect.objectContaining({
        totalCents: 5000,
        items: [expect.objectContaining({ unitPriceCents: 2500 })],
      }),
    );
    expect(paymentGateway.createCharge).toHaveBeenCalledWith(
      expect.objectContaining({ amountCents: 5000, customerEmail: user.email }),
    );
  });

  it('permite checkout de reserva pendente mesmo após pausar novas vendas', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => reservation } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...event, salesEnabled: false }) } as Response);
    const order = { id: 'order-paused', totalCents: 5000, status: OrderStatus.PENDING_PAYMENT, items: [] };
    orders.findOne.mockResolvedValue(null);
    orders.create.mockResolvedValue(order);
    paymentGateway.createCharge.mockResolvedValue({ providerReference: 'payment-1', paymentUrl: 'mock://checkout' });
    orders.findOneAndUpdate.mockResolvedValue({ ...order, paymentUrl: 'mock://checkout' });
    await expect(service.create({ reservationId: reservation.id }, user, 'Bearer token')).resolves.toMatchObject({ paymentUrl: 'mock://checkout' });
    expect(paymentGateway.createCharge).toHaveBeenCalled();
  });

  it('não cria pedido de reserva existente após o encerramento do evento', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => reservation } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...event, status: 'finished' }) } as Response);
    await expect(service.create({ reservationId: reservation.id }, user, 'Bearer token')).rejects.toBeInstanceOf(ConflictException);
    expect(paymentGateway.createCharge).not.toHaveBeenCalled();
  });

  it('repassa URLs de retorno e origem pública ao gateway de pagamento', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => reservation,
      } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => event } as Response);
    const order = {
      id: 'order-2',
      totalCents: 5000,
      status: OrderStatus.PENDING_PAYMENT,
      items: [{ ...reservation.items[0], eventId: event.id, unitPriceCents: 2500 }],
    };
    orders.findOne.mockResolvedValue(null);
    orders.create.mockResolvedValue(order);
    paymentGateway.createCharge.mockResolvedValue({
      providerReference: 'cs_mobile_1',
      paymentUrl: 'https://checkout.stripe.com/c/pay/cs_mobile_1',
    });
    orders.findOneAndUpdate.mockResolvedValue({ ...order, paymentUrl: 'https://checkout.stripe.com/c/pay/cs_mobile_1' });

    await service.create(
      {
        reservationId: reservation.id,
        successRedirectUrl: 'passflow://pagamento/sucesso',
        cancelRedirectUrl: 'passflow://pagamento/cancelamento',
      },
      user,
      'Bearer token',
      'http://192.168.0.200:3000',
    );

    expect(paymentGateway.createCharge).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: 'order-2',
        successRedirectUrl: 'passflow://pagamento/sucesso',
        cancelRedirectUrl: 'passflow://pagamento/cancelamento',
        publicApiOrigin: 'http://192.168.0.200:3000',
      }),
    );
  });

  it('impede criar pedido para reserva de outra pessoa', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ ...reservation, userId: 'other-user' }),
    } as Response);

    await expect(
      service.create({ reservationId: reservation.id }, user, 'Bearer token'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(orders.create).not.toHaveBeenCalled();
    expect(paymentGateway.createCharge).not.toHaveBeenCalled();
  });

  describe('requestRefund', () => {
    it('impede estorno de pedido de outra pessoa', async () => {
      const order = { userId: 'outro-cara' };

      orders.findById.mockResolvedValue(order);

      await expect(service.requestRefund('order-1', user, 'token')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('impede estorno se faltar menos de 24h', async () => {
      const order = { userId: user.id, status: OrderStatus.PAID, items: [{ eventId: 'event-1' }] };
      orders.findById.mockResolvedValue(order);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ startsAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() }),
      } as Response);

      await expect(service.requestRefund('order-1', user, 'token')).rejects.toThrow(
        '24 horas de antecedência',
      );
    });

    it('impede estorno se os ingressos já foram usados', async () => {
      const order = {
        userId: user.id,
        status: OrderStatus.PAID,
        paymentReference: 'pay-1',
        items: [{ eventId: 'event-1' }],
      };
      orders.findById.mockResolvedValue(order);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      } as Response);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ canRefund: false }),
      } as Response);

      await expect(service.requestRefund('order-1', user, 'token')).rejects.toThrow(
        'já foram utilizados',
      );
    });

    it('realiza o reembolso e emite evento', async () => {
      queue.emit.mockReturnValue(of(true));

      const order = {
        id: 'order-1',
        reservationId: 'res-1',
        userId: user.id,
        status: OrderStatus.PAID,
        paymentReference: 'pay-1',
        items: [{ eventId: 'event-1' }],
        save: jest.fn().mockResolvedValue({
          id: 'order-1',
          reservationId: 'res-1',
          status: OrderStatus.REFUNDED,
        }),
      };
      orders.findById.mockResolvedValue(order);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      } as Response);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ canRefund: true }),
      } as Response);

      await service.requestRefund('order-1', user, 'token');

      expect(paymentGateway.refund).toHaveBeenCalledWith('pay-1');

      expect(queue.emit).toHaveBeenCalledWith(EVENTS.ORDER_CANCELLED, expect.any(Object));
    });
  });

  describe('listByEvent', () => {
    it('lista os pedidos do evento ordenados do mais recente para o mais antigo', async () => {
      const expectedOrders = [{ id: 'order-2' }, { id: 'order-1' }];
      const sort = jest.fn().mockResolvedValue(expectedOrders);
      orders.find.mockReturnValue({ sort });

      const result = await service.listByEvent('event-1');

      expect(result).toBe(expectedOrders);
      expect(orders.find).toHaveBeenCalledWith({ 'items.eventId': 'event-1' });
      expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    });
  });

  describe('salesByEvent (RF-119)', () => {
    it('deve retornar os totais agregados de vendas por setor', async () => {
      const expectedReport = [
        { sectorId: 'sector-1', sold: 10, revenueCents: 25000 },
        { sectorId: 'sector-2', sold: 5, revenueCents: 50000 },
      ];

      orders.aggregate.mockResolvedValue(expectedReport);

      const result = await service.salesByEvent('event-1');

      expect(result).toBe(expectedReport);

      expect(orders.aggregate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            $match: { status: OrderStatus.PAID, 'items.eventId': 'event-1' },
          }),
          { $unwind: '$items' },
          expect.objectContaining({ $match: { 'items.eventId': 'event-1' } }),
        ]),
      );
    });
  });
});
