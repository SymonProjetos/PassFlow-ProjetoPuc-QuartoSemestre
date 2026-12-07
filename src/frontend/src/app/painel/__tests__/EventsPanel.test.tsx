import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock } from '@/test-utils/router-mock';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { getEventDashboardApi } from '@/api/dashboard/get-event-dashboard.api';
import { listMyEventsApi } from '@/api/event/list-my-events.api';
import { RequireRole } from '@/components/RequireRole';
import { AuthProvider } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import type { EventDashboardData } from '@/utils/types/dashboard.type';
import { EventStatus, type EventSummary } from '@/utils/types/event.type';
import { EventsPanel } from '../EventsPanel';

jest.mock('@/api/auth/check-session.api');
jest.mock('@/api/auth/logout.api');
jest.mock('@/api/event/list-my-events.api');
jest.mock('@/api/dashboard/get-event-dashboard.api');

const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;
const logoutApiMock = logoutApi as jest.MockedFunction<typeof logoutApi>;
const listMyEventsApiMock = listMyEventsApi as jest.MockedFunction<typeof listMyEventsApi>;
const getEventDashboardApiMock = getEventDashboardApi as jest.MockedFunction<typeof getEventDashboardApi>;

const organizador = {
  id: 'org-1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: UserRole.ORGANIZER,
  document: '11144477735',
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

function makeDashboard(eventId: string, sold: number): EventDashboardData {
  return {
    eventId,
    sales: [{ sectorId: 's1', sold, revenueCents: sold * 10000 }],
    attendance: { issued: sold, checkedIn: 0, occupancyRate: 0, timeseries: [] },
    financial: {
      dailySales: [],
      dailyPaymentMethods: [],
      dailySectorSales: [],
      dailyRefunds: [],
      dailyPendingReservations: [],
    },
  };
}

const eventosExemplo: EventSummary[] = [
  {
    id: 'ev-1',
    title: 'Festival de Verão 2027',
    startsAt: '2027-01-17T20:00:00.000Z',
    imageUrl: 'https://example.com/festival.png',
    status: EventStatus.PUBLISHED,
    kind: 'sectored',
    category: 'Música',
    venue: { name: 'Esplanada Mineirão', city: 'Belo Horizonte' },
    sectors: [
      { id: 's1', name: 'Pista', capacity: 60 },
      { id: 's2', name: 'VIP', capacity: 40 },
    ],
  },
  {
    id: 'ev-2',
    title: 'Cineart - Filme Especial',
    startsAt: '2026-12-20T22:00:00.000Z',
    status: EventStatus.DRAFT,
    kind: 'seated',
    category: 'Cinema',
    venue: { name: 'Cineart Centro', city: 'Belo Horizonte' },
    sectors: [{ id: 's3', name: 'Plateia', capacity: 100 }],
  },
  {
    id: 'ev-3',
    title: 'Show de MPB',
    startsAt: '2027-02-20T22:00:00.000Z',
    status: EventStatus.PUBLISHED,
    kind: 'sectored',
    category: 'Música',
    venue: { name: 'Palácio das Artes', city: 'Belo Horizonte' },
    sectors: [{ id: 's4', name: 'Pista', capacity: 200 }],
  },
  {
    id: 'ev-4',
    title: 'Exposição Imersiva 360',
    startsAt: '2027-01-15T15:00:00.000Z',
    status: EventStatus.PUBLISHED,
    kind: 'sectored',
    category: 'Arte',
    venue: { name: 'Museu', city: 'Belo Horizonte' },
    sectors: [],
  },
];

function renderPainel() {
  return render(
    <AuthProvider>
      <RequireRole roles={[UserRole.ORGANIZER]}>
        <EventsPanel />
      </RequireRole>
    </AuthProvider>,
  );
}

describe('Tela Gestão de Eventos — /painel/eventos (RF-119)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    logoutApiMock.mockResolvedValue();
    checkSessionApiMock.mockResolvedValue(organizador);
    listMyEventsApiMock.mockResolvedValue(eventosExemplo);
    getEventDashboardApiMock.mockImplementation(async (id) => {
      if (id === 'ev-1') return makeDashboard(id, 92);
      if (id === 'ev-2') return makeDashboard(id, 0);
      if (id === 'ev-3') return makeDashboard(id, 140);
      return makeDashboard(id, 0);
    });
  });

  it('exibe cabeçalho, colunas da tabela, categorias de estrutura, ritmo de vendas e status', async () => {
    renderPainel();

    expect(await screen.findByRole('heading', { name: 'Gestão de Eventos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /criar novo evento/i })).toHaveAttribute(
      'href',
      '/painel/eventos/novo',
    );

    const table = await screen.findByRole('table');
    expect(within(table).getByRole('columnheader', { name: 'EVENTO' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'DATA' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'CATEGORIA' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'VENDAS' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'STATUS' })).toBeInTheDocument();

    expect(screen.getByRole('img', { name: 'Imagem do evento Festival de Verão 2027' })).toHaveAttribute(
      'src',
      'https://example.com/festival.png',
    );

    expect(screen.getByText('17/01/2027')).toBeInTheDocument();
    expect(screen.getByText('20/12/2026')).toBeInTheDocument();

    expect(screen.getByText('Múltiplos Setores')).toBeInTheDocument();
    expect(screen.getByText('Lugar Marcado')).toBeInTheDocument();
    expect(screen.getByText('Setor Único')).toBeInTheDocument();

    expect(await screen.findByText('92% vendido')).toBeInTheDocument();
    expect(screen.getByText('70% vendido')).toBeInTheDocument();

    expect(screen.getAllByText('Ativo')).toHaveLength(3);
    expect(screen.getByText('Rascunho')).toBeInTheDocument();
    expect(screen.getByText('Mostrando 4 de 4 eventos')).toBeInTheDocument();
  });

  it('abre o menu de ações por linha com links corretos e Editar habilitado somente para rascunho', async () => {
    const user = userEvent.setup();
    renderPainel();

    await screen.findByText('92% vendido');

    await user.click(screen.getByRole('button', { name: 'Ações do evento Festival de Verão 2027' }));
    const menuPublicado = screen.getByRole('menu');
    expect(within(menuPublicado).getByRole('menuitem', { name: /ver indicadores/i })).toHaveAttribute(
      'href',
      '/painel/ev-1',
    );
    expect(within(menuPublicado).getByRole('menuitem', { name: /ver detalhes/i })).toHaveAttribute(
      'href',
      '/painel/ev-1/detalhes',
    );
    expect(within(menuPublicado).getByRole('menuitem', { name: /editar/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Ações do evento Cineart - Filme Especial' }));
    const menuRascunho = screen.getByRole('menu');
    expect(within(menuRascunho).getByRole('menuitem', { name: /^editar$/i })).toHaveAttribute(
      'href',
      '/painel/ev-2/editar',
    );
  });

  it('filtra eventos por busca textual, categoria e status, e limpa filtros', async () => {
    const user = userEvent.setup();
    renderPainel();

    await screen.findByText('Festival de Verão 2027');

    const searchInput = screen.getByRole('searchbox', { name: 'Buscar por evento' });
    await user.type(searchInput, 'MPB');

    expect(screen.getByText('Show de MPB')).toBeInTheDocument();
    expect(screen.queryByText('Festival de Verão 2027')).not.toBeInTheDocument();
    expect(screen.getByText('Mostrando 1 de 1 evento')).toBeInTheDocument();

    await user.clear(searchInput);
    await user.click(screen.getByRole('button', { name: /filtros/i }));

    await user.selectOptions(screen.getByLabelText('Categoria'), 'seated');
    expect(screen.getByText('Cineart - Filme Especial')).toBeInTheDocument();
    expect(screen.queryByText('Show de MPB')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Status'), EventStatus.PUBLISHED);
    expect(screen.getByText('Nenhum evento encontrado')).toBeInTheDocument();
    expect(
      screen.getByText('Nenhum evento corresponde aos termos de busca ou filtros aplicados.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getByText('Festival de Verão 2027')).toBeInTheDocument();
    expect(screen.getByText('Mostrando 4 de 4 eventos')).toBeInTheDocument();
  });

  it('degrada graciosamente quando getEventDashboardApi falha para um evento', async () => {
    getEventDashboardApiMock.mockImplementation(async (id) => {
      if (id === 'ev-1') throw new Error('Gateway indisponível');
      return makeDashboard(id, 50);
    });

    renderPainel();

    expect(await screen.findByText('Festival de Verão 2027')).toBeInTheDocument();
    const row = screen.getByText('Festival de Verão 2027').closest('tr');
    expect(row).not.toBeNull();
    expect(await within(row as HTMLElement).findByText('—')).toBeInTheDocument();
  });

  it('não exibe a criação para o administrador da plataforma', async () => {
    checkSessionApiMock.mockResolvedValue({ ...organizador, role: UserRole.ADMIN });
    render(
      <AuthProvider>
        <EventsPanel />
      </AuthProvider>,
    );
    await screen.findByText('Festival de Verão 2027');
    expect(screen.queryByRole('link', { name: /criar novo evento/i })).not.toBeInTheDocument();
  });

  it('exibe mensagem amigável quando o organizador ainda não tem eventos', async () => {
    listMyEventsApiMock.mockResolvedValue([]);

    renderPainel();

    expect(await screen.findByText('Nenhum evento encontrado')).toBeInTheDocument();
    expect(
      screen.getByText('Você ainda não possui eventos cadastrados nesta conta de organizador.'),
    ).toBeInTheDocument();
  });

  it('barra usuário com perfil cliente (customer) e redireciona para a home', async () => {
    checkSessionApiMock.mockResolvedValue({
      ...organizador,
      role: UserRole.CUSTOMER,
    });

    renderPainel();

    await waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith('/');
    });
    expect(listMyEventsApiMock).not.toHaveBeenCalled();
  });

  it('pagina os resultados quando há mais de 12 eventos', async () => {
    const user = userEvent.setup();
    const muitosEventos: EventSummary[] = Array.from({ length: 14 }, (_, index) => ({
      id: `ev-${index + 1}`,
      title: `Evento Paginado ${index + 1}`,
      startsAt: '2027-03-10T20:00:00.000Z',
      status: EventStatus.PUBLISHED,
      kind: 'sectored',
      venue: { name: 'Arena', city: 'Belo Horizonte' },
      sectors: [{ id: `sec-${index + 1}`, name: 'Pista', capacity: 100 }],
    }));

    listMyEventsApiMock.mockResolvedValue(muitosEventos);
    getEventDashboardApiMock.mockImplementation(async (id) => makeDashboard(id, 40));

    renderPainel();

    expect(await screen.findByText('Evento Paginado 1')).toBeInTheDocument();
    expect(screen.getByText('Evento Paginado 12')).toBeInTheDocument();
    expect(screen.queryByText('Evento Paginado 13')).not.toBeInTheDocument();
    expect(screen.getByText('Mostrando 1–12 de 14 eventos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '2' }));

    expect(screen.getByText('Evento Paginado 13')).toBeInTheDocument();
    expect(screen.getByText('Evento Paginado 14')).toBeInTheDocument();
    expect(screen.queryByText('Evento Paginado 1')).not.toBeInTheDocument();
    expect(screen.getByText('Mostrando 13–14 de 14 eventos')).toBeInTheDocument();
  });
});
