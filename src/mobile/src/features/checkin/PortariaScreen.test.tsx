import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { validateTicket } from '@/services/checkin';
import { getEventDashboard } from '@/services/dashboard';
import { listMyEvents } from '@/services/events';
import PortariaScreen from '@/app/portaria';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'gate_operator' } }),
}));
jest.mock('@/services/events', () => ({ listMyEvents: jest.fn() }));
jest.mock('@/services/dashboard', () => ({ getEventDashboard: jest.fn() }));
jest.mock('@/services/checkin', () => ({ validateTicket: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(listMyEvents).mockResolvedValue([
    {
      id: 'evt1',
      title: 'Festival',
      category: 'show',
      kind: 'sectored',
      status: 'published',
      startsAt: '2026-12-01T20:00:00Z',
      venue: { name: 'Arena', city: 'Belo Horizonte' },
      sectors: [],
    },
  ]);
});

it('valida o código na mesma tela com o perfil de portaria', async () => {
  jest.mocked(validateTicket).mockResolvedValue({ allowed: false, reason: 'already_used' });
  await render(<PortariaScreen />);

  const field = await screen.findByPlaceholderText('Ex: PF-2026-0001');
  await fireEvent.changeText(field, '  A118  ');
  await fireEvent.press(screen.getByRole('button', { name: 'Validar' }));

  expect(validateTicket).toHaveBeenCalledWith('a118', 'evt1');
  expect(await screen.findByText('Ingresso já utilizado')).toBeOnTheScreen();
  expect(router.push).not.toHaveBeenCalled();
  expect(getEventDashboard).not.toHaveBeenCalled();
});

it('abre o scanner com a intenção explícita de iniciar a câmera', async () => {
  await render(<PortariaScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Ativar Câmera' }));

  expect(router.push).toHaveBeenCalledWith({
    pathname: '/portaria/scanner',
    params: { eventId: 'evt1', title: 'Festival', camera: 'on' },
  });
});
