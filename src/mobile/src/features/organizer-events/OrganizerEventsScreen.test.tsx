import { fireEvent, render, screen } from '@testing-library/react-native';
import OrganizerEventsScreen from './OrganizerEventsScreen';
import { listMyEvents } from '@/services/events';
import { getEventDashboard } from '@/services/dashboard';

const mockPush = jest.fn();
let mockRole = 'organizer';
jest.mock('expo-router', () => ({ router: { push: (...args: unknown[]) => mockPush(...args), back: jest.fn() } }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { role: mockRole } }) }));
jest.mock('@/services/events', () => ({ listMyEvents: jest.fn(), resolveEventImageUrl: () => null }));
jest.mock('@/services/dashboard', () => ({ getEventDashboard: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  mockRole = 'organizer';
  jest.mocked(getEventDashboard).mockResolvedValue({ eventId: 'e1', sales: [], attendance: { issued: 0, checkedIn: 0, occupancyRate: 0, timeseries: [] } });
  jest.mocked(listMyEvents).mockResolvedValue([
    { id: 'e1', title: 'Festival', kind: 'sectored', category: 'show', startsAt: '2027-01-01T18:00:00Z', status: 'published', venue: { name: 'Arena', city: 'São Paulo' }, sectors: [] },
    { id: 'e2', title: 'Peça', kind: 'seated', category: 'teatro', startsAt: '2026-01-01T18:00:00Z', status: 'finished', venue: { name: 'Teatro', city: 'Rio' }, sectors: [] },
  ]);
});

it('lista eventos vinculados, filtra e abre o detalhe', async () => {
  await render(<OrganizerEventsScreen />);
  expect(await screen.findByText('Festival')).toBeTruthy();
  expect((await screen.findAllByText('Ingressos vendidos: 0 / 0')).length).toBe(2);
  expect(screen.getByText('Setor único')).toBeTruthy();
  await fireEvent.press(screen.getByText('Encerrados'));
  expect(screen.queryByText('Festival')).toBeNull();
  expect(screen.getByText('Peça')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ver detalhes'));
  expect(mockPush).toHaveBeenCalledWith('/gestao-eventos/e2');
});

it('informa indisponibilidade sem apresentar venda zero quando a API falha', async () => {
  jest.mocked(getEventDashboard).mockRejectedValue(new Error('Sem conexão'));
  await render(<OrganizerEventsScreen />);
  expect((await screen.findAllByText('Vendas indisponíveis')).length).toBe(2);
});

it('consulta os eventos vinculados do operador pela rota autenticada', async () => {
  mockRole = 'gate_operator';
  await render(<OrganizerEventsScreen />);
  expect(await screen.findByText('Festival')).toBeTruthy();
  expect(listMyEvents).toHaveBeenCalled();
  expect(getEventDashboard).not.toHaveBeenCalled();
});
