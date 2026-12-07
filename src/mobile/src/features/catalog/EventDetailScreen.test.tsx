import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/services/api';
import type { EventSummary } from '@/services/events';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockGetEvent = jest.fn();
const mockGetAvailability = jest.fn();
const mockCreateReservation = jest.fn();

let mockEventId: string | undefined = 'evt-1';
let mockUser: { id: string; name: string; email: string; role: string } | null = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: 'customer',
};

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: () => mockBack(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: mockEventId }),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser }),
}));
jest.mock('@/services/events', () => {
  const actual = jest.requireActual('@/services/events');
  return {
    ...actual,
    getEvent: (...args: unknown[]) => mockGetEvent(...args),
  };
});
jest.mock('@/services/commerce', () => ({
  getAvailability: (...args: unknown[]) => mockGetAvailability(...args),
  createReservation: (...args: unknown[]) => mockCreateReservation(...args),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import EventDetailScreen from './EventDetailScreen';

const SECTORED_EVENT: EventSummary = {
  id: 'evt-1',
  title: 'Festival de Verão 2027',
  category: 'Festivais',
  kind: 'sectored',
  startsAt: '2027-01-15T21:00:00.000Z',
  endsAt: '2027-01-16T02:00:00.000Z',
  description: 'O maior festival do verão carioca.',
  venue: {
    name: 'Parque Olímpico',
    city: 'Rio de Janeiro',
    state: 'RJ',
    address: 'Av. Abelardo Bueno',
    number: '3401',
  },
  sectors: [
    { id: 'sec-1', name: 'Pista - Inteira', capacity: 100, priceCents: 30000 },
    { id: 'sec-2', name: 'Pista - Meia-Entrada', capacity: 100, priceCents: 15000 },
  ],
};

const SEATED_EVENT: EventSummary = {
  id: 'evt-2',
  title: 'O Auto da Compadecida',
  category: 'Teatros',
  kind: 'seated',
  startsAt: '2026-12-10T23:30:00.000Z',
  description: 'Espetáculo teatral clássico.',
  venue: {
    name: 'Teatro Bradesco Rio',
    city: 'Rio de Janeiro',
    state: 'RJ',
  },
  sectors: [
    {
      id: 'sec-a',
      name: 'Camarote',
      capacity: 10,
      priceCents: 12000,
      seats: [
        { code: 'A1', row: 'A', number: 1, accessible: true },
        { code: 'A2', row: 'A', number: 2, available: false },
        { code: 'A3', row: 'A', number: 3 },
      ],
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockEventId = 'evt-1';
  mockUser = {
    id: 'u1',
    name: 'Mariana Lopes',
    email: 'mariana@email.com',
    role: 'customer',
  };
  mockGetEvent.mockResolvedValue(SECTORED_EVENT);
  mockGetAvailability.mockResolvedValue({
    eventId: 'evt-1',
    sectors: [
      { sectorId: 'sec-1', capacity: 100, available: 40 },
      { sectorId: 'sec-2', capacity: 100, available: 25 },
    ],
    takenSeats: [],
  });
  mockCreateReservation.mockResolvedValue({ id: 'res-1' });
});

describe('Detalhes do Evento (RF-108)', () => {
  it('cria reserva na seleção de setor e navega para checkout', async () => {
    await render(<EventDetailScreen />);

    expect(await screen.findByText('Festival de Verão 2027')).toBeTruthy();
    expect(screen.getByText('O maior festival do verão carioca.')).toBeTruthy();
    expect(screen.getByText(/Parque Olímpico/)).toBeTruthy();
    expect(screen.getByText('40 disponíveis')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Aumentar quantidade de Pista - Meia-Entrada'));
    await fireEvent.press(screen.getByText('Comprar Ingressos'));

    await waitFor(() => {
      expect(mockCreateReservation).toHaveBeenCalledWith('evt-1', [
        { sectorId: 'sec-2', quantity: 1 },
      ]);
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/checkout',
        params: { reservationId: 'res-1' },
      });
    });
  });

  it('exibe mapa de assentos para evento seated destacando ocupados e acessíveis (PcD)', async () => {
    mockEventId = 'evt-2';
    mockGetEvent.mockResolvedValue(SEATED_EVENT);
    mockGetAvailability.mockResolvedValue({
      eventId: 'evt-2',
      sectors: [{ sectorId: 'sec-a', capacity: 10, available: 8 }],
      takenSeats: [{ sectorId: 'sec-a', seatCode: 'A3' }],
    });

    await render(<EventDetailScreen />);

    expect(await screen.findByText('O Auto da Compadecida')).toBeTruthy();
    await fireEvent.press(screen.getByText('Escolher no Mapa'));

    expect(await screen.findByText('Selecione seus assentos')).toBeTruthy();
    expect(screen.getByLabelText('Assento A1, acessível PcD')).toBeTruthy();
    expect(screen.getByLabelText('Assento A2, indisponível')).toBeDisabled();
    expect(screen.getByLabelText('Assento A3, indisponível')).toBeDisabled();
    expect(screen.getByLabelText('Assento A2, indisponível')).toHaveStyle({ backgroundColor: '#e5e7eb' });
    expect(screen.getByLabelText('Assento A3, indisponível')).toHaveStyle({ backgroundColor: '#e5e7eb' });
    expect(screen.getByText('Indisponível')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Assento A1, acessível PcD'));
    await fireEvent.press(screen.getByText('Confirmar'));

    await fireEvent.press(screen.getByText('Comprar Ingressos'));

    await waitFor(() => {
      expect(mockCreateReservation).toHaveBeenCalledWith('evt-2', [
        { sectorId: 'sec-a', seatId: 'A1', quantity: 1 },
      ]);
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/checkout',
        params: { reservationId: 'res-1' },
      });
    });
  });

  it('atualiza o mapa ao reabrir e remove assentos que foram reservados', async () => {
    mockEventId = 'evt-2';
    mockGetEvent.mockResolvedValue(SEATED_EVENT);
    const initial = {
      eventId: 'evt-2',
      sectors: [{ sectorId: 'sec-a', capacity: 10, available: 8 }],
      takenSeats: [],
    };
    mockGetAvailability.mockResolvedValue(initial);
    await render(<EventDetailScreen />);
    await screen.findByText('O Auto da Compadecida');
    await fireEvent.press(screen.getByText('Escolher no Mapa'));
    await fireEvent.press(await screen.findByLabelText('Assento A1, acessível PcD'));
    await fireEvent.press(screen.getByText('Confirmar'));
    mockGetAvailability.mockResolvedValue({
      ...initial,
      takenSeats: [{ sectorId: 'sec-a', seatCode: 'A1' }],
    });
    await fireEvent.press(screen.getByText('Escolher no Mapa'));
    expect(await screen.findByLabelText('Assento A1, acessível PcD, indisponível')).toBeDisabled();
    expect(screen.getByText('0 / 4 Selecionados')).toBeTruthy();
  });

  it('mantém os detalhes visíveis com aviso se getAvailability falhar', async () => {
    mockGetAvailability.mockRejectedValue(new ApiError(503, 'Inventory indisponível'));

    await render(<EventDetailScreen />);

    expect(await screen.findByText('Festival de Verão 2027')).toBeTruthy();
    expect(screen.getByText('O maior festival do verão carioca.')).toBeTruthy();
    expect(
      screen.getByText(/Não foi possível consultar a disponibilidade em tempo real/),
    ).toBeTruthy();
  });

  it('exibe modal convidando visitante para login e não chama createReservation', async () => {
    mockUser = null;
    await render(<EventDetailScreen />);

    await screen.findByText('Festival de Verão 2027');
    await fireEvent.press(screen.getByLabelText('Aumentar quantidade de Pista - Meia-Entrada'));
    await fireEvent.press(screen.getByText('Comprar Ingressos'));

    expect(await screen.findByText('Entre para reservar seus ingressos')).toBeTruthy();
    expect(mockCreateReservation).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Entrar na minha conta'));
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('trata 404 e 400 exibindo tela amigável de evento não encontrado', async () => {
    mockGetEvent.mockRejectedValueOnce(new ApiError(404, 'Evento não encontrado'));
    await render(<EventDetailScreen />);

    expect(await screen.findByText('Evento não encontrado ou indisponível')).toBeTruthy();
    await fireEvent.press(screen.getByText('Voltar para eventos'));
    expect(mockReplace).toHaveBeenCalledWith('/eventos');

    mockReplace.mockClear();
    mockGetEvent.mockRejectedValueOnce(new ApiError(400, 'Invalid ObjectId'));
    await render(<EventDetailScreen />);

    expect(await screen.findByText('Evento não encontrado ou indisponível')).toBeTruthy();
  });
});