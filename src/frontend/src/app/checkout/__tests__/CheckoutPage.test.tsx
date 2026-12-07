import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setSearchParams } from '@/test-utils/router-mock';
import { cancelReservationApi } from '@/api/reservations/cancel-reservation.api';
import { createReservationApi } from '@/api/reservations/create-reservation.api';
import { getReservationApi } from '@/api/reservations/get-reservation.api';
import { createOrderApi } from '@/api/orders/create-order.api';
import { getEventApi } from '@/api/event/get-event.api';
import { listEventsApi } from '@/api/event/list-events.api';
import { ReservationStatus } from '@/utils/types/reservation.type';
import { OrderStatus } from '@/utils/types/order.type';
import { CheckoutPage } from '../CheckoutPage';

// Mock do Provider de Autenticação para evitar o erro do AuthProvider
jest.mock('@/providers/auth.provider', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Luisa Helena', email: 'luisa@email.com' },
    token: 'fake-token',
    isAuthenticated: true,
  }),
}));

jest.mock('@/api/reservations/cancel-reservation.api');
jest.mock('@/api/reservations/create-reservation.api');
jest.mock('@/api/reservations/get-reservation.api');
jest.mock('@/api/orders/create-order.api');
jest.mock('@/api/event/get-event.api');
jest.mock('@/api/event/list-events.api');

const cancelReservationApiMock = cancelReservationApi as jest.MockedFunction<typeof cancelReservationApi>;
const createReservationApiMock = createReservationApi as jest.MockedFunction<typeof createReservationApi>;
const getReservationApiMock = getReservationApi as jest.MockedFunction<typeof getReservationApi>;
const createOrderApiMock = createOrderApi as jest.MockedFunction<typeof createOrderApi>;
const getEventApiMock = getEventApi as jest.MockedFunction<typeof getEventApi>;
const listEventsApiMock = listEventsApi as jest.MockedFunction<typeof listEventsApi>;

const mockEvent = {
  id: 'ev1',
  title: 'Show de Rock 2026',
  description: 'Grande festival ao vivo',
  status: 'published' as const,
  category: 'show',
  city: 'Belo Horizonte',
  venue: 'Mineirão',
  startsAt: '2026-11-20T21:00:00.000Z',
  kind: 'general_admission' as const,
  sectors: [
    { id: 'sec1', name: 'Pista Comum', capacity: 500, priceCents: 10000 },
    { id: 'sec2', name: 'Camarote VIP', capacity: 100, priceCents: 25000 },
  ],
};

const mockReservation = {
  id: 'res1',
  userId: 'u1',
  eventId: 'ev1',
  status: ReservationStatus.PENDING,
  expiresAt: new Date(Date.now() + 1800 * 1000).toISOString(),
  items: [{ sectorId: 'sec1', seatId: null, quantity: 2 }],
  createdAt: new Date().toISOString(),
};

describe('Tela de Checkout e Reserva (RF-109, RF-111, RF-112)', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    jest.clearAllMocks();
    setSearchParams('');
    listEventsApiMock.mockResolvedValue([mockEvent]);
    getEventApiMock.mockResolvedValue(mockEvent);
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('exibe o formulário para selecionar setor e quantidade', async () => {
    render(<CheckoutPage />);

    expect(await screen.findByText('Show de Rock 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reservar Ingresso/i })).toBeInTheDocument();
  });

  it('cria a reserva temporária (RF-109) ao submeter', async () => {
    const user = userEvent.setup();
    createReservationApiMock.mockResolvedValue(mockReservation);

    render(<CheckoutPage />);

    await screen.findByText('Show de Rock 2026');
    await user.click(screen.getByRole('button', { name: /Reservar Ingresso/i }));

    await waitFor(() => {
      expect(createReservationApiMock).toHaveBeenCalledWith({
        eventId: 'ev1',
        items: [{ sectorId: 'sec1', quantity: 1 }],
      });
    });

    expect(await screen.findByText(/Vagas reservadas com sucesso/i)).toBeInTheDocument();
    expect(screen.getByText(/Tempo restante da sua reserva/i)).toBeInTheDocument();
  });

  it('reserva todos os assentos selecionados em setores diferentes', async () => {
    const user = userEvent.setup();
    const params = new URLSearchParams({ eventId: 'ev1' });
    params.append('seat', JSON.stringify({ sectorId: 'sec1', seatId: 'A1' }));
    params.append('seat', JSON.stringify({ sectorId: 'sec2', seatId: 'B1' }));
    setSearchParams(params.toString());
    getEventApiMock.mockResolvedValue({ ...mockEvent, kind: 'seated' } as never);
    createReservationApiMock.mockResolvedValue({ ...mockReservation, items: [
      { sectorId: 'sec1', seatId: 'A1', quantity: 1 },
      { sectorId: 'sec2', seatId: 'B1', quantity: 1 },
    ] });
    render(<CheckoutPage />);
    await user.click(await screen.findByRole('button', { name: /Reservar Ingresso/i }));
    await waitFor(() => expect(createReservationApiMock).toHaveBeenCalledWith({ eventId: 'ev1', items: [
      { sectorId: 'sec1', seatId: 'A1', quantity: 1 },
      { sectorId: 'sec2', seatId: 'B1', quantity: 1 },
    ] }));
    expect(screen.getAllByText(/350,00/).length).toBeGreaterThan(0);
  });

  it('permite cancelar a reserva (RF-109) liberando as vagas', async () => {
    const user = userEvent.setup();
    setSearchParams('reservationId=res1');
    getReservationApiMock.mockResolvedValue(mockReservation);
    cancelReservationApiMock.mockResolvedValue();

    render(<CheckoutPage />);

    expect(await screen.findByRole('button', { name: /Cancelar Reserva/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Cancelar Reserva/i }));

    await waitFor(() => {
      expect(cancelReservationApiMock).toHaveBeenCalledWith('res1');
    });

    expect(await screen.findByText(/Reserva cancelada com sucesso/i)).toBeInTheDocument();
  });

  it('inicia o pagamento via Stripe (RF-111 / RF-112) gerando a sessão', async () => {
    const user = userEvent.setup();
    setSearchParams('reservationId=res1');
    getReservationApiMock.mockResolvedValue(mockReservation);

    const mockOrder = {
      id: 'ord1',
      userId: 'u1',
      reservationId: 'res1',
      status: OrderStatus.PENDING_PAYMENT,
      totalCents: 20000,
      paymentUrl: 'https://checkout.stripe.com/c/pay/cs_test_mock',
      items: [],
      createdAt: new Date().toISOString(),
    };
    createOrderApiMock.mockResolvedValue(mockOrder);

    const locationMock = { href: '' };
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: locationMock,
    });

    render(<CheckoutPage />);

    const payButton = await screen.findByRole('button', { name: /Pagar com Stripe/i });
    await user.click(payButton);

    await waitFor(() => {
      expect(createOrderApiMock).toHaveBeenCalledWith({ reservationId: 'res1' });
    });

    expect(locationMock.href).toBe('https://checkout.stripe.com/c/pay/cs_test_mock');
  });

  it('exibe a tela de Checkout/Revisão com Lugar Marcado e assento reservado (RF-109 / Figma node 572-2430)', async () => {
    const mockSeatedReservation = {
      id: 'res-seated-1',
      userId: 'u1',
      eventId: 'ev1',
      status: ReservationStatus.PENDING,
      expiresAt: new Date(Date.now() + 900 * 1000).toISOString(),
      items: [{ sectorId: 'sec1', seatId: 'A-12', quantity: 1 }],
      createdAt: new Date().toISOString(),
    };

    setSearchParams('reservationId=res-seated-1');
    getReservationApiMock.mockResolvedValue(mockSeatedReservation);

    render(<CheckoutPage />);

    const reservedSeat = await screen.findByLabelText('Lugar Marcado Reservado');

    expect(reservedSeat).toHaveTextContent(/Assento\s*A-12/i);
    expect(screen.getByText(/Bloqueado no Mapa/i)).toBeInTheDocument();
    expect(screen.getByText(/Lugar Marcado · Reserva Ativa/i)).toBeInTheDocument();

    expect(
      await screen.findByText(/Tempo restante da sua reserva temporária/i),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Pagar com Stripe/i })).toBeInTheDocument();
  });
});
