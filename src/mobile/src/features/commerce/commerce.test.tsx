import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, Linking } from 'react-native';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockListPublishedEvents = jest.fn();
const mockGetAvailability = jest.fn();
const mockCreateReservation = jest.fn();
const mockGetReservation = jest.fn();
const mockGetEvent = jest.fn();
const mockGetProfile = jest.fn();
const mockCreateOrder = jest.fn();
const mockGetOrder = jest.fn();
const mockListOrders = jest.fn();
const mockCancelReservation = jest.fn();
const mockBack = jest.fn();
let mockPreventRemove: ((options: { repeat: () => void }) => void) | undefined;
let mockAuthLoading = false;
let mockSearchParams: Record<string, string | undefined> = { reservationId: 'reservation-1' };

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: (...args: unknown[]) => mockBack(...args),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockSearchParams,
  usePreventRemove: (_enabled: boolean, callback: typeof mockPreventRemove) => { mockPreventRemove = callback; return jest.fn(); },
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    loading: mockAuthLoading,
    user: { id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'customer' },
  }),
}));
jest.mock('@/services/events', () => ({
  listPublishedEvents: (...args: unknown[]) => mockListPublishedEvents(...args),
  getEvent: (...args: unknown[]) => mockGetEvent(...args),
}));
jest.mock('@/services/commerce', () => ({
  getAvailability: (...args: unknown[]) => mockGetAvailability(...args),
  createReservation: (...args: unknown[]) => mockCreateReservation(...args),
  getReservation: (...args: unknown[]) => mockGetReservation(...args),
  createOrder: (...args: unknown[]) => mockCreateOrder(...args),
  getOrder: (...args: unknown[]) => mockGetOrder(...args),
  listOrders: (...args: unknown[]) => mockListOrders(...args),
  cancelReservation: (...args: unknown[]) => mockCancelReservation(...args),
}));
jest.mock('@/services/profile', () => ({
  getProfile: (...args: unknown[]) => mockGetProfile(...args),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import PurchaseScreen from './PurchaseScreen';
import CheckoutScreen from './CheckoutScreen';
import PaymentResultScreen from './PaymentResultScreen';

const EVENT = {
  id: 'event-1',
  title: 'Festival de Verão',
  category: 'Música',
  kind: 'sectored' as const,
  startsAt: '2027-01-15T21:00:00.000Z',
  venue: { name: 'Parque Olímpico', city: 'Rio de Janeiro' },
  sectors: [{ id: 'sector-1', name: 'Pista', capacity: 100, priceCents: 8000 }],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockAuthLoading = false;
  mockListOrders.mockResolvedValue([]);
  mockCancelReservation.mockResolvedValue(undefined);
  mockSearchParams = { reservationId: 'reservation-1' };
  mockListPublishedEvents.mockResolvedValue([EVENT]);
  mockGetAvailability.mockResolvedValue({
    eventId: EVENT.id,
    sectors: [{ sectorId: 'sector-1', capacity: 100, available: 20 }],
    takenSeats: [],
  });
  mockCreateReservation.mockResolvedValue({ id: 'reservation-1' });
  mockGetReservation.mockResolvedValue({
    id: 'reservation-1',
    eventId: EVENT.id,
    status: 'pending',
    expiresAt: new Date(Date.now() + 35 * 60 * 1000).toISOString(),
    items: [{ sectorId: 'sector-1', quantity: 1 }],
  });
  mockGetEvent.mockResolvedValue(EVENT);
  mockGetProfile.mockResolvedValue({
    id: 'user-1',
    name: 'Ana',
    email: 'ana@example.com',
    role: 'customer',
    document: '11144477735',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  mockCreateOrder.mockResolvedValue({
    id: 'order-1',
    reservationId: 'reservation-1',
    status: 'pending_payment',
    totalCents: 8000,
    paymentUrl: 'https://checkout.stripe.com/c/pay/session-1',
    paidAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    refundedAt: null,
    items: [],
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('compra Mobile', () => {
  it('cria uma reserva para o setor selecionado e navega ao checkout', async () => {
    await render(<PurchaseScreen />);
    await fireEvent.press(await screen.findByText('Festival de Verão'));
    await screen.findByText('20 disponíveis · R$ 80,00');
    await fireEvent.press(screen.getByLabelText('Aumentar quantidade de Pista'));
    await waitFor(() => expect(screen.getByText('1 selecionado(s)')).toBeTruthy());
    await fireEvent.press(screen.getByText('Reservar e continuar'));

    await waitFor(() => {
      expect(mockCreateReservation).toHaveBeenCalledWith('event-1', [
        { sectorId: 'sector-1', quantity: 1 },
      ]);
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/checkout',
      params: { reservationId: 'reservation-1' },
    });
  });

  it('cria o pedido e abre o checkout hospedado do Stripe', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<CheckoutScreen />);
    expect(await screen.findByText('Preparar pagamento no Stripe')).toBeTruthy();
    expect(mockCreateOrder).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Preparar pagamento no Stripe'));

    await waitFor(() => {
      expect(mockCreateOrder).toHaveBeenCalledWith('reservation-1');
      expect(openURL).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/session-1');
    });
  });

  it('não redireciona prematuramente para cancelamento ao retornar do Stripe com pagamento ainda pendente', async () => {
    let appStateListener: ((state: string) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
      appStateListener = listener as (state: string) => void;
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    mockGetOrder.mockResolvedValue({
      id: 'order-1',
      reservationId: 'reservation-1',
      status: 'pending_payment',
      totalCents: 8000,
      paymentUrl: 'https://checkout.stripe.com/c/pay/session-1',
      paidAt: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      refundedAt: null,
      items: [],
    });

    await render(<CheckoutScreen />);
    await fireEvent.press(await screen.findByText('Preparar pagamento no Stripe'));
    await waitFor(() => expect(appStateListener).toBeDefined());

    await act(async () => {
      appStateListener?.('active');
    });

    await waitFor(() => expect(mockGetOrder).toHaveBeenCalledWith('order-1'));
    expect(mockReplace).not.toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/pagamento/cancelamento' }),
    );
  });

  it('confirma a saída e libera reserva antes de iniciar pagamento', async () => {
    await render(<CheckoutScreen />);
    await fireEvent.press(await screen.findByText('‹ Voltar'));
    expect(screen.getByText('Liberar reserva?')).toBeTruthy();
    expect(mockCancelReservation).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Liberar e voltar'));
    await waitFor(() => expect(mockCancelReservation).toHaveBeenCalledWith('reservation-1'));
    expect(mockBack).toHaveBeenCalled();
  });

  it('protege o botão de voltar do dispositivo e não cancela ao continuar no checkout', async () => {
    await render(<CheckoutScreen />);
    await screen.findByText('Preparar pagamento no Stripe');
    const repeat = jest.fn();
    await act(() => mockPreventRemove?.({ repeat }));
    expect(screen.getByText('Liberar reserva?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Continuar no checkout'));
    expect(mockCancelReservation).not.toHaveBeenCalled();
    expect(repeat).not.toHaveBeenCalled();
  });

  it('libera a reserva antes de repetir a navegação do dispositivo', async () => {
    await render(<CheckoutScreen />);
    await screen.findByText('Preparar pagamento no Stripe');
    const repeat = jest.fn();
    await act(() => mockPreventRemove?.({ repeat }));
    await fireEvent.press(screen.getByText('Liberar e voltar'));
    await waitFor(() => expect(mockCancelReservation).toHaveBeenCalledWith('reservation-1'));
    expect(repeat).toHaveBeenCalled();
  });

  it('permanece no checkout quando não consegue liberar a reserva', async () => {
    mockCancelReservation.mockRejectedValueOnce(new Error('Sem conexão'));
    await render(<CheckoutScreen />);
    await fireEvent.press(await screen.findByText('‹ Voltar'));
    await fireEvent.press(screen.getByText('Liberar e voltar'));
    expect(await screen.findByText('Não foi possível liberar a reserva. Tente novamente.')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('mantém a reserva e avisa quando o pagamento já foi iniciado', async () => {
    mockListOrders.mockResolvedValue([{ id: 'order-1', reservationId: 'reservation-1', status: 'pending_payment', paymentUrl: 'https://checkout.stripe.com/c/pay/session-1', totalCents: 8000 }]);
    await render(<CheckoutScreen />);
    await fireEvent.press(await screen.findByText('‹ Voltar'));
    expect(screen.getByText('Reserva ainda ativa')).toBeTruthy();
    await fireEvent.press(screen.getByText('Sair mesmo assim'));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockCancelReservation).not.toHaveBeenCalled();
  });

  it('não libera automaticamente após tentativa de pagamento com resultado desconhecido', async () => {
    mockCreateOrder.mockRejectedValueOnce(new Error('Sem conexão'));
    await render(<CheckoutScreen />);
    await fireEvent.press(await screen.findByText('Preparar pagamento no Stripe'));
    await screen.findByText('Não foi possível iniciar o pagamento seguro pelo Stripe.');
    await fireEvent.press(screen.getByText('‹ Voltar'));
    expect(screen.getByText('Reserva ainda ativa')).toBeTruthy();
    await fireEvent.press(screen.getByText('Sair mesmo assim'));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockCancelReservation).not.toHaveBeenCalled();
  });

  it('exibe feedback de pagamento realizado e botão para ver ingressos na carteira', async () => {
    mockAuthLoading = true;
    mockSearchParams = { orderId: 'order-paid-12345678' };
    mockGetOrder.mockResolvedValue({
      id: 'order-paid-12345678',
      reservationId: 'reservation-1',
      status: 'paid',
      totalCents: 8000,
      paymentUrl: null,
      paidAt: '2026-01-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      refundedAt: null,
      items: [],
    });

    const rendered = await render(<PaymentResultScreen kind="success" />);
    expect(mockGetOrder).not.toHaveBeenCalled();

    mockAuthLoading = false;
    await rendered.rerender(<PaymentResultScreen kind="success" />);

    expect(await screen.findByText('Pagamento realizado!')).toBeTruthy();
    expect(
      screen.getByText(
        'Seu pagamento foi confirmado com sucesso. Seus ingressos já estão disponíveis na sua carteira digital.',
      ),
    ).toBeTruthy();

    await fireEvent.press(screen.getByText('Ver ingressos na carteira'));
    expect(mockReplace).toHaveBeenCalledWith('/carteira');
  });

  it('tenta novamente automaticamente na tela de sucesso quando o pedido ainda está pending_payment', async () => {
    jest.useFakeTimers();
    try {
      mockSearchParams = { orderId: 'order-sync-12345678' };
      mockGetOrder
        .mockResolvedValueOnce({
          id: 'order-sync-12345678',
          reservationId: 'reservation-1',
          status: 'pending_payment',
          totalCents: 8000,
          paymentUrl: null,
          paidAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          refundedAt: null,
          items: [],
        })
        .mockResolvedValueOnce({
          id: 'order-sync-12345678',
          reservationId: 'reservation-1',
          status: 'paid',
          totalCents: 8000,
          paymentUrl: null,
          paidAt: '2026-01-01T00:00:00.000Z',
          createdAt: '2026-01-01T00:00:00.000Z',
          refundedAt: null,
          items: [],
        });

      await render(<PaymentResultScreen kind="success" />);
      expect(await screen.findByText('Confirmando pagamento')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(2000);
      });

      expect(await screen.findByText('Pagamento realizado!')).toBeTruthy();
      expect(mockGetOrder).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});
