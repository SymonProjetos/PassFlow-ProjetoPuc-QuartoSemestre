import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EventDetailScreen from '@/features/catalog/EventDetailScreen';
import CheckoutScreen from './CheckoutScreen';

let mockParams: Record<string, string> = { id: 'event-1' };
let mockReserved = false;
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockCreateOrder = jest.fn();
const mockEvent = {
  id: 'event-1',
  title: 'Teatro',
  kind: 'seated' as const,
  category: 'Teatro',
  startsAt: '2027-01-01T20:00:00Z',
  venue: { name: 'Teatro', city: 'São Paulo' },
  sectors: [
    {
      id: 'sector-1',
      name: 'Plateia',
      capacity: 2,
      priceCents: 5000,
      seats: [
        { code: 'A6', row: 'A', number: 6 },
        { code: 'A7', row: 'A', number: 7 },
      ],
    },
  ],
};
const mockItems = [
  { sectorId: 'sector-1', seatId: 'A6', quantity: 1 },
  { sectorId: 'sector-1', seatId: 'A7', quantity: 1 },
];

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: () => mockBack(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  usePreventRemove: () => jest.fn(),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1', name: 'Comprador', role: 'customer' } }),
}));
jest.mock('@/services/events', () => ({
  getEvent: async () => mockEvent,
  resolveEventImageUrl: () => null,
}));
jest.mock('@/services/profile', () => ({
  getProfile: async () => ({ name: 'Comprador', email: 'teste@example.com' }),
}));
jest.mock('@/services/commerce', () => ({
  getAvailability: async () => ({
    eventId: 'event-1',
    sectors: [{ sectorId: 'sector-1', capacity: 2, available: mockReserved ? 0 : 2 }],
    takenSeats: mockReserved
      ? mockItems.map((item) => ({ sectorId: item.sectorId, seatCode: item.seatId }))
      : [],
  }),
  createReservation: async () => {
    mockReserved = true;
    return { id: 'reservation-1' };
  },
  getReservation: async () => ({
    id: 'reservation-1',
    eventId: 'event-1',
    status: 'pending',
    expiresAt: new Date(Date.now() + 35 * 60 * 1000).toISOString(),
    items: mockItems,
  }),
  cancelReservation: async () => {
    mockReserved = false;
  },
  listOrders: async () => [],
  createOrder: (...args: unknown[]) => mockCreateOrder(...args),
  getOrder: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: 'event-1' };
  mockReserved = false;
});

it('reserva, vai ao checkout e libera os assentos ao voltar', async () => {
  const details = await render(<EventDetailScreen />);
  await fireEvent.press(await screen.findByText('Escolher no Mapa'));
  await fireEvent.press(await screen.findByLabelText('Assento A6'));
  await fireEvent.press(screen.getByLabelText('Assento A7'));
  await fireEvent.press(screen.getByText('Confirmar'));
  await fireEvent.press(screen.getByText('Comprar Ingressos'));

  await waitFor(() => expect(mockReserved).toBe(true));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/checkout',
    params: { reservationId: 'reservation-1' },
  });

  await details.unmount();
  mockParams = { reservationId: 'reservation-1' };
  const checkout = await render(<CheckoutScreen />);
  await fireEvent.press(await screen.findByText('‹ Voltar'));
  await fireEvent.press(screen.getByText('Liberar e voltar'));
  await waitFor(() => expect(mockReserved).toBe(false));
  expect(mockCreateOrder).not.toHaveBeenCalled();
  expect(mockBack).toHaveBeenCalled();

  await checkout.unmount();
  mockParams = { id: 'event-1' };
  await render(<EventDetailScreen />);
  await fireEvent.press(await screen.findByText('Escolher no Mapa'));
  expect(await screen.findByLabelText('Assento A6')).toBeEnabled();
  expect(screen.getByLabelText('Assento A7')).toBeEnabled();
});