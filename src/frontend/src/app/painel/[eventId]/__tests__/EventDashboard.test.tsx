import { AxiosError, type AxiosResponse } from 'axios';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock, setRouteParams } from '@/test-utils/router-mock';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { getEventDashboardApi } from '@/api/dashboard/get-event-dashboard.api';
import { getEventApi } from '@/api/event/get-event.api';
import { RequireRole } from '@/components/RequireRole';
import { AuthProvider } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import { EventStatus, type EventSummary } from '@/utils/types/event.type';
import type { EventDashboardData } from '@/utils/types/dashboard.type';
import { EventDashboard } from '../EventDashboard';

jest.mock('@/api/auth/check-session.api');
jest.mock('@/api/auth/logout.api');
jest.mock('@/api/dashboard/get-event-dashboard.api');
jest.mock('@/api/event/get-event.api');

const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;
const logoutApiMock = logoutApi as jest.MockedFunction<typeof logoutApi>;
const getEventDashboardApiMock = getEventDashboardApi as jest.MockedFunction<
  typeof getEventDashboardApi
>;
const getEventApiMock = getEventApi as jest.MockedFunction<typeof getEventApi>;

const organizador = {
  id: 'org-1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: UserRole.ORGANIZER,
  document: '11144477735',
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

const eventoExemplo: EventSummary = {
  id: 'ev-1',
  title: 'Festival PassFlow 2026',
  startsAt: '2026-11-15T23:00:00.000Z',
  status: EventStatus.PUBLISHED,
  venue: { name: 'Esplanada Mineirão', city: 'Belo Horizonte' },
  sectors: [
    { id: 'sec-pista', name: 'Pista VIP' },
    { id: 'sec-camarote', name: 'Camarote' },
  ],
};

const dashboardPopulado: EventDashboardData = {
  eventId: 'ev-1',
  sales: [
    { sectorId: 'sec-pista', sold: 100, revenueCents: 1500000 }, // R$ 15.000,00
    { sectorId: 'sec-desconhecido', sold: 80, revenueCents: 950000 }, // R$ 9.500,00
  ],
  attendance: {
    issued: 180,
    checkedIn: 135,
    occupancyRate: 75,
    timeseries: [
      { time: '2026-11-15T22:00:00.000Z', count: 55 }, // 19:00 local
      { time: '2026-11-15T23:00:00.000Z', count: 80 }, // 20:00 local
    ],
  },
  financial: {
    dailySales: [],
    dailyPaymentMethods: [],
    dailySectorSales: [],
    dailyRefunds: [],
    dailyPendingReservations: [],
  },
};

function renderDashboard() {
  return render(
    <AuthProvider>
      <RequireRole roles={[UserRole.ORGANIZER]}>
        <EventDashboard eventId="ev-1" />
      </RequireRole>
    </AuthProvider>,
  );
}

describe('Tela Dashboard do Evento — /painel/[eventId] (RF-119)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setRouteParams({ eventId: 'ev-1' });
    logoutApiMock.mockResolvedValue();
    checkSessionApiMock.mockResolvedValue(organizador);
    getEventApiMock.mockResolvedValue(eventoExemplo);
    getEventDashboardApiMock.mockResolvedValue(dashboardPopulado);
  });

  it('exibe KPIs formatados (moeda e %), traduz sectorId e tolera setor desconhecido', async () => {
    renderDashboard();

    expect(await screen.findByText('Festival PassFlow 2026')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    // Receita somada em centavos: 1.500.000 + 950.000 = 2.450.000 -> R$ 24.500,00
    expect(screen.getAllByText(/R\$\s*24\.500,00/).length).toBeGreaterThanOrEqual(1);

    // Setor conhecido traduzido e setor desconhecido sem quebrar a tela
    expect(screen.getByText('Pista VIP')).toBeInTheDocument();
    expect(screen.getByText('Setor (sec-desconhecido)')).toBeInTheDocument();

    // Horários convertidos de UTC para America/Sao_Paulo
    expect(screen.getByText('19:00')).toBeInTheDocument();
    expect(screen.getByText('20:00')).toBeInTheDocument();
  });

  it('trata evento com zero ingressos mostrando 0%, mensagem de sem vendas e sem NaN', async () => {
    getEventDashboardApiMock.mockResolvedValue({
      eventId: 'ev-1',
      sales: [],
      attendance: {
        issued: 0,
        checkedIn: 0,
        occupancyRate: 0,
        timeseries: [],
      },
      financial: {
        dailySales: [],
        dailyPaymentMethods: [],
        dailySectorSales: [],
        dailyRefunds: [],
        dailyPendingReservations: [],
      },
    });

    renderDashboard();

    expect(await screen.findByText('0%')).toBeInTheDocument();
    expect(screen.getByText(/sem vendas/i)).toBeInTheDocument();
    expect(screen.getByText(/nenhum check-in registrado/i)).toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it('exibe aviso específico quando o gateway retorna 502 (serviço indisponível)', async () => {
    const erro502 = new AxiosError(
      'Bad Gateway',
      'ERR_BAD_RESPONSE',
      undefined,
      undefined,
      { status: 502, data: { statusCode: 502, message: 'Bad Gateway' } } as AxiosResponse,
    );
    getEventDashboardApiMock.mockRejectedValue(erro502);

    renderDashboard();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/um dos serviços de relatório está indisponível/i);
  });

  it('recarrega os indicadores ao clicar no botão Atualizar', async () => {
    const user = userEvent.setup();
    renderDashboard();

    expect(await screen.findByText('75%')).toBeInTheDocument();
    expect(getEventDashboardApiMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Atualizar' }));

    await waitFor(() => {
      expect(getEventDashboardApiMock).toHaveBeenCalledTimes(2);
    });
  });

  it('barra acesso de cliente (customer) pelo guarda de perfil', async () => {
    checkSessionApiMock.mockResolvedValue({
      ...organizador,
      role: UserRole.CUSTOMER,
    });

    renderDashboard();

    await waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith('/');
    });
    expect(getEventDashboardApiMock).not.toHaveBeenCalled();
  });
});

