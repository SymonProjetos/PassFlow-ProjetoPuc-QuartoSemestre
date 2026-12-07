import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/services/api';
import ReviewSelectionScreen from './ReviewSelectionScreen';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockGetEvent = jest.fn();
const mockCreateReservation = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), replace: (...args: unknown[]) => mockReplace(...args) },
  useLocalSearchParams: () => mockParams,
  usePreventRemove: () => jest.fn(),
}));
jest.mock('@/services/events', () => ({ getEvent: (...args: unknown[]) => mockGetEvent(...args) }));
jest.mock('@/services/commerce', () => ({ createReservation: (...args: unknown[]) => mockCreateReservation(...args) }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const items = [{ sectorId: 's1', seatId: 'A6', quantity: 1 }, { sectorId: 's1', seatId: 'A7', quantity: 1 }];
beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { eventId: 'e1', items: JSON.stringify(items) };
  mockGetEvent.mockResolvedValue({
    id: 'e1', title: 'Teatro', startsAt: '2027-01-01T20:00:00Z', kind: 'seated',
    venue: { name: 'Teatro', city: 'São Paulo' },
    sectors: [{ id: 's1', name: 'Plateia', priceCents: 5000, capacity: 10, seats: [{ code: 'A6' }, { code: 'A7' }] }],
  });
  mockCreateReservation.mockResolvedValue({ id: 'r1' });
});

it('mostra os assentos sem reservar e permite voltar para a seleção', async () => {
  await render(<ReviewSelectionScreen />);
  expect(await screen.findByText('Plateia · Assento A6')).toBeTruthy();
  expect(screen.getByText('Plateia · Assento A7')).toBeTruthy();
  expect(screen.getByText(/ainda não estão reservados/)).toBeTruthy();
  await fireEvent.press(screen.getByText('‹ Voltar ao evento'));
  expect(mockBack).toHaveBeenCalled();
  expect(mockCreateReservation).not.toHaveBeenCalled();
});

it('reserva apenas após confirmação explícita e abre o checkout', async () => {
  await render(<ReviewSelectionScreen />);
  await fireEvent.press(await screen.findByText('Reservar e continuar'));
  await waitFor(() => expect(mockCreateReservation).toHaveBeenCalledWith('e1', items));
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/checkout', params: { reservationId: 'r1' } });
});

it('não permite reservar uma seleção inválida', async () => {
  mockParams.items = 'inválido';
  await render(<ReviewSelectionScreen />);
  expect(await screen.findByText(/Seleção inválida/)).toBeTruthy();
  expect(screen.queryByText('Reservar e continuar')).toBeNull();
  expect(mockCreateReservation).not.toHaveBeenCalled();
});

it('mostra o conflito se outra pessoa reservar um dos lugares', async () => {
  mockCreateReservation.mockRejectedValueOnce(new ApiError(409, 'Assento indisponível'));
  await render(<ReviewSelectionScreen />);
  await fireEvent.press(await screen.findByText('Reservar e continuar'));
  expect(await screen.findByText('Assento indisponível')).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('‹ Voltar ao evento'));
  expect(mockBack).toHaveBeenCalled();
});

it('avisa que o resultado da reserva é incerto quando a conexão falha', async () => {
  mockCreateReservation.mockRejectedValueOnce(new ApiError(0, 'Sem conexão'));
  await render(<ReviewSelectionScreen />);
  await fireEvent.press(await screen.findByText('Reservar e continuar'));
  expect(await screen.findByText(/Os lugares podem ficar temporariamente indisponíveis/)).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
});
