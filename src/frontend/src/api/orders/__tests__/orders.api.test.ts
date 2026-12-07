import MockAdapter from 'axios-mock-adapter';
import { api } from '@/lib/axios';
import { createOrderApi } from '../create-order.api';
import { getOrderApi } from '../get-order.api';
import { listMyOrdersApi } from '../list-my-orders.api';
import { refundOrderApi } from '../refund-order.api';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import { OrderStatus } from '@/utils/types/order.type';

describe('Orders API (RF-111, RF-112, RF-113)', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(api);
  });

  afterEach(() => {
    mock.restore();
  });

  it('createOrderApi — cria pedido e gera URL do Stripe Checkout', async () => {
    const payload = { reservationId: 'res123' };
    const mockOrder = {
      id: 'ord123',
      userId: 'u1',
      reservationId: 'res123',
      status: OrderStatus.PENDING_PAYMENT,
      totalCents: 15000,
      paymentUrl: 'https://checkout.stripe.com/c/pay/cs_test_123',
      items: [],
      createdAt: '2026-10-30T15:00:00.000Z',
    };

    mock.onPost(RoutesApi.ORDERS).reply(201, mockOrder);

    const result = await createOrderApi(payload);
    expect(result).toEqual(mockOrder);
    expect(result.paymentUrl).toContain('checkout.stripe.com');
  });

  it('listMyOrdersApi — lista histórico de compras do usuário', async () => {
    const mockOrders = [
      {
        id: 'ord1',
        userId: 'u1',
        reservationId: 'res1',
        status: OrderStatus.PAID,
        totalCents: 12000,
        items: [],
        createdAt: '2026-10-30T10:00:00.000Z',
      },
    ];

    mock.onGet(RoutesApi.ORDERS_ME).reply(200, mockOrders);

    const result = await listMyOrdersApi();
    expect(result).toEqual(mockOrders);
  });

  it('refundOrderApi — solicita cancelamento e reembolso sanitizando o ID na URL (RF-116)', async () => {
    const mockRefunded = {
      id: 'ord/1',
      userId: 'u1',
      reservationId: 'res1',
      status: OrderStatus.REFUNDED,
      totalCents: 12000,
      items: [],
      createdAt: '2026-10-30T10:00:00.000Z',
    };

    mock.onPost(`${RoutesApi.ORDERS}/ord%2F1/refund`).reply(200, mockRefunded);

    const result = await refundOrderApi('ord/1');
    expect(result.status).toBe(OrderStatus.REFUNDED);
  });

  it('getOrderApi — consulta os detalhes de um pedido específico', async () => {
    const mockOrder = {
      id: 'ord1',
      userId: 'u1',
      reservationId: 'res1',
      status: OrderStatus.PAID,
      totalCents: 12000,
      items: [],
      createdAt: '2026-10-30T10:00:00.000Z',
    };

    mock.onGet(`${RoutesApi.ORDERS}/ord1`).reply(200, mockOrder);

    const result = await getOrderApi('ord1');
    expect(result).toEqual(mockOrder);
  });
});

