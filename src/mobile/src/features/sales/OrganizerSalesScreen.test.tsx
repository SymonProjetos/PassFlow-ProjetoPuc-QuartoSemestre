import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import VendasLayout from '@/app/vendas/_layout';
import { ApiError } from '@/services/api';
import type { EventDashboardData, OrganizerSalesResponse } from '@/services/dashboard';
import type { EventSummary } from '@/services/events';
import OrganizerSalesScreen from './OrganizerSalesScreen';

const mockListMyEvents = jest.fn();
const mockListOrganizerSales = jest.fn();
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
  listOrganizerSales: (...args: unknown[]) => mockListOrganizerSales(...args),
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const PAST_DATE = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
const ONGOING_DATE = new Date(Date.now() - 15 * 60 * 1000).toISOString();
const FUTURE_DATE = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
const TODAY_ISO = new Date().toISOString();
const YESTERDAY_ISO = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const EVENTS: EventSummary[] = [
  {
    id: 'evt-past',
    title: 'Evento Encerrado Ontem',
    category: 'Shows',
    kind: 'sectored',
    startsAt: PAST_DATE,
    status: 'published',
    salesEnabled: true,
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
    salesEnabled: true,
    venue: { name: 'Parque Olímpico', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [
      { id: 'sec-1', name: 'Pista Premium', capacity: 1500, priceCents: 13200 },
      { id: 'sec-2', name: 'Camarote', capacity: 1000, priceCents: 49500 },
    ],
  },
  {
    id: 'evt-next',
    title: 'O Auto da Compadecida',
    category: 'Teatros',
    kind: 'seated',
    startsAt: FUTURE_DATE,
    status: 'published',
    salesEnabled: true,
    venue: { name: 'Teatro Bradesco', city: 'São Paulo', state: 'SP' },
    sectors: [{ id: 'sec-a', name: 'Plateia', capacity: 300, priceCents: 8000 }],
  },
];

const SALES_RESPONSE: OrganizerSalesResponse = {
  summary: {
    soldTickets: 2352,
    approvedOrders: 3,
    availableTickets: 448,
    pendingReservations: 2,
    totalOrders: 5,
    totalCapacity: 2800,
    activeEvents: 2,
    trends: {
      soldTicketsPct: null,
      approvedOrdersPct: null,
      pendingReservationsPct: null,
    },
  },
  events: [
    { id: 'evt-today', title: 'Festival de Verão 2027', startsAt: ONGOING_DATE, status: 'published' },
    { id: 'evt-next', title: 'O Auto da Compadecida', startsAt: FUTURE_DATE, status: 'published' },
  ],
  items: [
    {
      id: 'ord-1',
      orderNumber: 'A1B2C3D4',
      customer: { id: 'c1', name: 'Amelia Cannoz', email: 'amelia@mail.com' },
      event: { id: 'evt-today', title: 'Festival de Verão 2027', startsAt: ONGOING_DATE, status: 'published' },
      items: [{ sectorId: 'sec-1', sectorName: 'Pista Premium', seatId: null, quantity: 2, unitPriceCents: 13200 }],
      ticketLabel: 'Pista Premium',
      quantity: 2,
      totalCents: 26400,
      paymentMethod: 'pix',
      paymentReference: 'PIX-001',
      status: 'paid',
      createdAt: TODAY_ISO,
      paidAt: TODAY_ISO,
    },
    {
      id: 'ord-2',
      orderNumber: 'E5F6G7H8',
      customer: { id: 'c2', name: 'Lucas Andrade', email: 'lucas@mail.com' },
      event: { id: 'evt-today', title: 'Festival de Verão 2027', startsAt: ONGOING_DATE, status: 'published' },
      items: [{ sectorId: 'sec-2', sectorName: 'Camarote', seatId: null, quantity: 1, unitPriceCents: 49500 }],
      ticketLabel: 'Camarote',
      quantity: 1,
      totalCents: 49500,
      paymentMethod: 'card_credit',
      paymentReference: 'CRD-002',
      status: 'paid',
      createdAt: TODAY_ISO,
      paidAt: TODAY_ISO,
    },
    {
      id: 'ord-3',
      orderNumber: 'I9J0K1L2',
      customer: { id: 'c3', name: 'Guilherme Santos', email: 'gui@mail.com' },
      event: { id: 'evt-today', title: 'Festival de Verão 2027', startsAt: ONGOING_DATE, status: 'published' },
      items: [{ sectorId: 'sec-2', sectorName: 'Camarote', seatId: null, quantity: 1, unitPriceCents: 49500 }],
      ticketLabel: 'Camarote',
      quantity: 1,
      totalCents: 49500,
      paymentMethod: 'boleto',
      paymentReference: 'BOL-003',
      status: 'pending_payment',
      createdAt: YESTERDAY_ISO,
      paidAt: null,
    },
    {
      id: 'ord-4',
      orderNumber: 'M3N4O5P6',
      customer: { id: 'c4', name: 'Marina Costa', email: 'marina@mail.com' },
      event: { id: 'evt-next', title: 'O Auto da Compadecida', startsAt: FUTURE_DATE, status: 'published' },
      items: [{ sectorId: 'sec-a', sectorName: 'Plateia', seatId: 'A12', quantity: 1, unitPriceCents: 8000 }],
      ticketLabel: 'Plateia · Assento A12',
      quantity: 1,
      totalCents: 8000,
      paymentMethod: 'pix',
      paymentReference: 'PIX-004',
      status: 'paid',
      createdAt: TODAY_ISO,
      paidAt: TODAY_ISO,
    },
  ],
  unavailableEventsCount: 0,
};

const DASHBOARD_TODAY: EventDashboardData = {
  eventId: 'evt-today',
  sales: [
    { sectorId: 'sec-1', sold: 1500, revenueCents: 40000000 },
    { sectorId: 'sec-2', sold: 850, revenueCents: 24850000 },
  ],
  attendance: { issued: 2350, checkedIn: 0, occupancyRate: 0, timeseries: [] },
};

const DASHBOARD_NEXT: EventDashboardData = {
  eventId: 'evt-next',
  sales: [{ sectorId: 'sec-a', sold: 120, revenueCents: 960000 }],
  attendance: { issued: 120, checkedIn: 0, occupancyRate: 0, timeseries: [] },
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
  mockListOrganizerSales.mockResolvedValue(SALES_RESPONSE);
  mockGetEventDashboard.mockImplementation(async (eventId: string) =>
    eventId === 'evt-next' ? DASHBOARD_NEXT : DASHBOARD_TODAY,
  );
});

describe('OrganizerSalesScreen', () => {
  it('renderiza resumo de vendas e lista pedidos do evento agrupados por dia', async () => {
    await render(<OrganizerSalesScreen />);

    expect(await screen.findByText('Festival de Verão 2027')).toBeTruthy();
    expect(screen.getByText('Vendas Ativas')).toBeTruthy();
    expect(screen.getByText(/2\.350\s*\/\s*2\.500/)).toBeTruthy();
    expect(screen.getByText(/648\.500,00/)).toBeTruthy();
    expect(screen.getByText('150')).toBeTruthy();
    expect(screen.getByText('3 registros')).toBeTruthy();
    expect(screen.getByText('HOJE')).toBeTruthy();
    expect(screen.getByText('ONTEM')).toBeTruthy();
    expect(screen.getByText('Amelia Cannoz')).toBeTruthy();
    expect(screen.getByText('Pista Premium - Pix')).toBeTruthy();
    expect(screen.getByText('Lucas Andrade')).toBeTruthy();
    expect(screen.getByText('Camarote - Cartão de Crédito')).toBeTruthy();
    expect(screen.getByText('Guilherme Santos')).toBeTruthy();
    expect(screen.getByText('Camarote - Boleto')).toBeTruthy();
    expect(screen.queryByText('Marina Costa')).toBeNull();
    expect(screen.queryByText('Evento Encerrado Ontem')).toBeNull();
  });

  it('troca de evento pelo bottom sheet de seleção e oculta eventos passados', async () => {
    await render(<OrganizerSalesScreen />);
    await screen.findByText('Amelia Cannoz');

    await fireEvent.press(screen.getByLabelText('Selecionar evento: Festival de Verão 2027'));
    expect(await screen.findByText('Selecionar Evento')).toBeTruthy();
    expect(screen.queryByText('Evento Encerrado Ontem')).toBeNull();

    const searchInput = screen.getByPlaceholderText('Buscar por evento ativo');
    await fireEvent.changeText(searchInput, 'Compadecida');
    await fireEvent.press(screen.getByText('O Auto da Compadecida'));

    await waitFor(() => expect(mockGetEventDashboard).toHaveBeenCalledWith('evt-next'));
    expect(await screen.findByText('Marina Costa')).toBeTruthy();
    expect(screen.getByText('1 registro')).toBeTruthy();
    expect(screen.queryByText('Amelia Cannoz')).toBeNull();
  });

  it('filtra pedidos por busca textual e pelo modal de filtros', async () => {
    await render(<OrganizerSalesScreen />);
    await screen.findByText('Amelia Cannoz');

    await fireEvent.changeText(
      screen.getByPlaceholderText('Buscar por pedido, cliente ou ingresso'),
      'Lucas',
    );
    expect(screen.getByText('Lucas Andrade')).toBeTruthy();
    expect(screen.queryByText('Amelia Cannoz')).toBeNull();
    expect(screen.getByText('1 registro')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Limpar busca'));
    expect(screen.getByText('3 registros')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Filtros'));
    expect(await screen.findByText('STATUS')).toBeTruthy();
    const aguardandoOptions = screen.getAllByText('Aguardando');
    await fireEvent.press(aguardandoOptions[aguardandoOptions.length - 1]);
    await fireEvent.press(screen.getByText('Aplicar'));

    expect(screen.getByText('Guilherme Santos')).toBeTruthy();
    expect(screen.queryByText('Amelia Cannoz')).toBeNull();
    expect(screen.getByText('1 registro')).toBeTruthy();
  });

  it('abre os detalhes do pedido ao tocar em um item da lista', async () => {
    await render(<OrganizerSalesScreen />);
    await screen.findByText('Amelia Cannoz');

    await fireEvent.press(screen.getByText('Amelia Cannoz'));
    expect(await screen.findByText('Pedido #A1B2C3D4')).toBeTruthy();
    expect(screen.getByText('amelia@mail.com')).toBeTruthy();
    expect(screen.getByText('PIX-001')).toBeTruthy();
  });

  it('exibe estado vazio quando só existem eventos que já passaram', async () => {
    mockListMyEvents.mockResolvedValueOnce([EVENTS[0]]);

    await render(<OrganizerSalesScreen />);

    expect(await screen.findByText('Nenhum evento ativo no momento')).toBeTruthy();
    expect(mockGetEventDashboard).not.toHaveBeenCalled();
  });

  it('exibe estado vazio quando não há vendas no evento', async () => {
    mockListOrganizerSales.mockResolvedValueOnce({
      ...SALES_RESPONSE,
      items: [],
    });

    await render(<OrganizerSalesScreen />);

    expect(await screen.findByText('Nenhuma venda registrada')).toBeTruthy();
  });

  it('exibe mensagem amigável para erro 502 e permite tentar novamente', async () => {
    mockListOrganizerSales
      .mockRejectedValueOnce(new ApiError(502, 'Bad Gateway'))
      .mockResolvedValueOnce(SALES_RESPONSE);

    await render(<OrganizerSalesScreen />);

    expect(
      await screen.findByText(
        'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.',
      ),
    ).toBeTruthy();

    await fireEvent.press(screen.getByText('Tentar novamente'));
    expect(await screen.findByText('Amelia Cannoz')).toBeTruthy();
  });
});

describe('VendasLayout (guarda de perfil)', () => {
  it('redireciona visitante para /login, comprador para / e libera organizador', async () => {
    mockAuthState = { loading: false, user: null };
    const guestView = await render(<VendasLayout />);
    expect(guestView.getByText('Redirect:/login')).toBeTruthy();

    mockAuthState = {
      loading: false,
      user: { id: 'c1', name: 'Cliente', email: 'c@e.com', role: 'customer' },
    };
    const customerView = await render(<VendasLayout />);
    expect(customerView.getByText('Redirect:/')).toBeTruthy();

    mockAuthState = {
      loading: false,
      user: { id: 'o1', name: 'Rafael', email: 'r@e.com', role: 'organizer' },
    };
    const organizerView = await render(<VendasLayout />);
    expect(organizerView.getByText('StackReady')).toBeTruthy();
  });
});
