import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import PainelLayout from '@/app/painel/_layout';
import { ApiError } from '@/services/api';
import type { EventDashboardData } from '@/services/dashboard';
import type { EventSummary } from '@/services/events';
import OrganizerDashboardScreen from './OrganizerDashboardScreen';

const mockPush = jest.fn();
const mockListMyEvents = jest.fn();
const mockGetEventDashboard = jest.fn();

let mockAuthState: {
  loading: boolean;
  user: { id: string; name: string; email: string; role: string } | null;
} = {
  loading: false,
  user: {
    id: 'org-1',
    name: 'Rafael Nunes',
    email: 'rafael@passflow.com',
    role: 'organizer',
  },
};

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Redirect: ({ href }: { href: string }) => React.createElement(Text, null, `Redirect:${href}`),
    Stack: () => React.createElement(Text, null, 'StackReady'),
    router: {
      push: (...args: unknown[]) => mockPush(...args),
    },
  };
});

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
  canAccessDashboard: (user: { role?: string } | null) =>
    user?.role === 'organizer' || user?.role === 'org_admin' || user?.role === 'admin',
}));

jest.mock('@/services/events', () => {
  const actual = jest.requireActual('@/services/events');
  return {
    ...actual,
    listMyEvents: (...args: unknown[]) => mockListMyEvents(...args),
  };
});

jest.mock('@/services/dashboard', () => ({
  getEventDashboard: (...args: unknown[]) => mockGetEventDashboard(...args),
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const PAST_DATE = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
const ONGOING_DATE = new Date(Date.now() - 15 * 60 * 1000).toISOString();
const FUTURE_DATE = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

const EVENTS: EventSummary[] = [
  {
    id: 'evt-past',
    title: 'Evento Encerrado Ontem',
    category: 'Shows',
    kind: 'sectored',
    startsAt: PAST_DATE,
    status: 'published',
    venue: { name: 'Arena Antiga', city: 'Curitiba', state: 'PR' },
    sectors: [{ id: 's-old', name: 'Pista', capacity: 100, priceCents: 5000 }],
  },
  {
    id: 'evt-today',
    title: 'Festival de Verão 2027',
    category: 'Festivais',
    kind: 'sectored',
    startsAt: ONGOING_DATE,
    endsAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    status: 'published',
    venue: { name: 'Parque Olímpico', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [
      { id: 'sec-1', name: 'Pista Premium', capacity: 1200, priceCents: 6000 },
      { id: 'sec-2', name: 'Camarote', capacity: 500, priceCents: 10000 },
      { id: 'sec-3', name: 'Pista Comum', capacity: 800, priceCents: 3000 },
    ],
  },
  {
    id: 'evt-next',
    title: 'O Auto da Compadecida',
    category: 'Teatros',
    kind: 'seated',
    startsAt: FUTURE_DATE,
    status: 'published',
    venue: { name: 'Teatro Bradesco', city: 'São Paulo', state: 'SP' },
    sectors: [{ id: 'sec-a', name: 'Plateia', capacity: 300, priceCents: 8000 }],
  },
];

const DASHBOARD_TODAY: EventDashboardData = {
  eventId: 'evt-today',
  sales: [
    { sectorId: 'sec-1', sold: 1180, revenueCents: 6000000 },
    { sectorId: 'sec-2', sold: 470, revenueCents: 3500000 },
    { sectorId: 'sec-3', sold: 700, revenueCents: 1740000 },
  ],
  attendance: {
    issued: 2350,
    checkedIn: 2140,
    occupancyRate: 91,
    timeseries: [],
    bySector: [
      { sectorId: 'sec-1', issued: 1180, checkedIn: 1110 },
      { sectorId: 'sec-2', issued: 470, checkedIn: 430 },
      { sectorId: 'sec-3', issued: 700, checkedIn: 600 },
    ],
  },
  recentActivity: [
    {
      id: 'act-1',
      attendeeName: 'Mariana Lopes',
      sectorId: 'sec-1',
      seatId: null,
      operatorName: 'Pedro Alves',
      status: 'allowed',
      usedAt: new Date(Date.now() - 20 * 1000).toISOString(),
    },
  ],
};

const DASHBOARD_NEXT: EventDashboardData = {
  eventId: 'evt-next',
  sales: [{ sectorId: 'sec-a', sold: 120, revenueCents: 960000 }],
  attendance: {
    issued: 120,
    checkedIn: 0,
    occupancyRate: 0,
    timeseries: [],
    bySector: [{ sectorId: 'sec-a', issued: 120, checkedIn: 0 }],
  },
  recentActivity: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockAuthState = {
    loading: false,
    user: {
      id: 'org-1',
      name: 'Rafael Nunes',
      email: 'rafael@passflow.com',
      role: 'organizer',
    },
  };
  mockListMyEvents.mockResolvedValue(EVENTS);
  mockGetEventDashboard.mockImplementation(async (eventId: string) =>
    eventId === 'evt-next' ? DASHBOARD_NEXT : DASHBOARD_TODAY,
  );
});

describe('OrganizerDashboardScreen (RF-119)', () => {
  it('seleciona automaticamente o evento ativo do dia, oculta passados e exibe KPIs, setores e atividade', async () => {
    await render(<OrganizerDashboardScreen />);

    expect(await screen.findByText('2.140 / 2.350')).toBeTruthy();
    expect(screen.getByText('Festival de Verão 2027')).toBeTruthy();
    expect(screen.getByText('Em Andamento')).toBeTruthy();
    expect(screen.getByText('91% presentes')).toBeTruthy();
    expect(screen.getByText('2.350 / 2.500')).toBeTruthy();
    expect(screen.getByText('150 restantes')).toBeTruthy();
    expect(screen.getByText('Vendas ativas')).toBeTruthy();
    expect(screen.getByText('Lotação por Setor')).toBeTruthy();
    expect(screen.getByText('Pista Premium')).toBeTruthy();
    expect(screen.getByText('1.110/1.180 (94%)')).toBeTruthy();
    expect(screen.getByText('Atividade na Portaria')).toBeTruthy();
    expect(screen.getByText('Mariana Lopes')).toBeTruthy();
    expect(screen.queryByText('Evento Encerrado Ontem')).toBeNull();
    expect(mockGetEventDashboard).toHaveBeenCalledWith('evt-today');
  });

  it('abre o bottom sheet de seleção, busca evento ativo e troca o dashboard', async () => {
    await render(<OrganizerDashboardScreen />);
    await screen.findByText('2.140 / 2.350');

    await fireEvent.press(screen.getByLabelText('Selecionar evento ativo: Festival de Verão 2027'));

    expect(await screen.findByText('Selecionar Evento')).toBeTruthy();
    expect(screen.queryByText('Evento Encerrado Ontem')).toBeNull();

    const searchInput = screen.getByPlaceholderText('Buscar evento ativo');
    await fireEvent.changeText(searchInput, 'Compadecida');

    expect(screen.getByText('O Auto da Compadecida')).toBeTruthy();
    await fireEvent.press(screen.getByText('O Auto da Compadecida'));

    await waitFor(() => expect(mockGetEventDashboard).toHaveBeenCalledWith('evt-next'));
    expect(await screen.findByText('0 / 120')).toBeTruthy();
    expect(screen.getByText('Nenhuma entrada registrada na portaria ainda.')).toBeTruthy();
  });

  it('navega para a portaria do evento ao tocar em Acessar Portaria ou Ver portaria e abre Minha Conta no perfil', async () => {
    await render(<OrganizerDashboardScreen />);
    await screen.findByText('2.140 / 2.350');

    await fireEvent.press(screen.getByText('Acessar Portaria'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/portaria/scanner',
      params: { eventId: 'evt-today', title: 'Festival de Verão 2027' },
    });

    await fireEvent.press(screen.getByText('Ver portaria'));
    expect(mockPush).toHaveBeenCalledTimes(2);

    await fireEvent.press(screen.getByLabelText('Perfil de Rafael Nunes'));
    expect(mockPush).toHaveBeenCalledWith('/minha-conta');
  });

  it('exibe estado vazio quando só existem eventos que já passaram', async () => {
    mockListMyEvents.mockResolvedValueOnce([EVENTS[0]]);

    await render(<OrganizerDashboardScreen />);

    expect(await screen.findByText('Nenhum evento ativo no momento')).toBeTruthy();
    expect(mockGetEventDashboard).not.toHaveBeenCalled();
  });

  it('exibe mensagem amigável para erro 502 e permite tentar novamente', async () => {
    mockGetEventDashboard
      .mockRejectedValueOnce(new ApiError(502, 'Bad Gateway'))
      .mockResolvedValueOnce(DASHBOARD_TODAY);

    await render(<OrganizerDashboardScreen />);

    expect(
      await screen.findByText(
        'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.',
      ),
    ).toBeTruthy();

    await fireEvent.press(screen.getByText('Tentar novamente'));
    expect(await screen.findByText('2.140 / 2.350')).toBeTruthy();
  });
});

describe('PainelLayout (guarda de perfil RF-119)', () => {
  it('redireciona visitante para /login, comprador para / e libera organizador', async () => {
    mockAuthState = { loading: false, user: null };
    const guestView = await render(<PainelLayout />);
    expect(guestView.getByText('Redirect:/login')).toBeTruthy();

    mockAuthState = {
      loading: false,
      user: { id: 'c1', name: 'Cliente', email: 'c@e.com', role: 'customer' },
    };
    const customerView = await render(<PainelLayout />);
    expect(customerView.getByText('Redirect:/')).toBeTruthy();

    mockAuthState = {
      loading: false,
      user: { id: 'o1', name: 'Rafael', email: 'r@e.com', role: 'organizer' },
    };
    const organizerView = await render(<PainelLayout />);
    expect(organizerView.getByText('StackReady')).toBeTruthy();
  });
});
