import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  listOrganizerEventReportsApi,
  type OrganizerEventReport,
} from '@/api/dashboard/list-organizer-event-reports.api';
import { EventStatus } from '@/utils/types/event.type';
import { ExecutiveReport } from '../ExecutiveReport';

jest.mock('@/api/dashboard/list-organizer-event-reports.api');

const listReportsMock = listOrganizerEventReportsApi as jest.MockedFunction<
  typeof listOrganizerEventReportsApi
>;

const sampleReports: OrganizerEventReport[] = [
  {
    event: {
      id: 'ev-1',
      title: 'Festival de Verão 2024',
      startsAt: '2024-01-15T20:00:00.000Z',
      status: EventStatus.PUBLISHED,
      venue: { name: 'Arena PassFlow', city: 'São Paulo' },
      sectors: [
        { id: 'sec-1', name: 'Pista', capacity: 1000, priceCents: 10000 },
      ],
    },
    dashboard: {
      eventId: 'ev-1',
      sales: [{ sectorId: 'sec-1', sold: 452, revenueCents: 3200000 }],
      attendance: {
        issued: 452,
        checkedIn: 400,
        occupancyRate: 88.5,
        timeseries: [],
      },
      financial: {
        dailySales: [
          {
            date: '2024-01-10',
            sold: 200,
            revenueCents: 1500000,
            saleOrders: 150,
            processingFeesCents: 50000,
            feeOrders: 150,
          },
          {
            date: '2024-01-14',
            sold: 252,
            revenueCents: 1700000,
            saleOrders: 180,
            processingFeesCents: 60000,
            feeOrders: 180,
          },
        ],
        dailyPaymentMethods: [],
        dailySectorSales: [],
        dailyRefunds: [],
        dailyPendingReservations: [{ date: '2024-01-14', pendingOrders: 12 }],
      },
    },
  },
  {
    event: {
      id: 'ev-2',
      title: 'Tech Conference SP',
      startsAt: '2024-02-22T14:00:00.000Z',
      status: EventStatus.DRAFT,
      venue: { name: 'Expo Center', city: 'São Paulo' },
      sectors: [
        { id: 'sec-2', name: 'VIP', capacity: 300, priceCents: 20000 },
      ],
    },
    dashboard: {
      eventId: 'ev-2',
      sales: [{ sectorId: 'sec-2', sold: 128, revenueCents: 1068000 }],
      attendance: {
        issued: 128,
        checkedIn: 0,
        occupancyRate: 0,
        timeseries: [],
      },
      financial: {
        dailySales: [
          {
            date: '2024-01-15',
            sold: 128,
            revenueCents: 1068000,
            saleOrders: 100,
            processingFeesCents: 30000,
            feeOrders: 100,
          },
        ],
        dailyPaymentMethods: [],
        dailySectorSales: [],
        dailyRefunds: [],
        dailyPendingReservations: [{ date: '2024-01-15', pendingOrders: 30 }],
      },
    },
  },
];

describe('Tela Dashboard Executivo — /painel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listReportsMock.mockResolvedValue({
      items: sampleReports,
      unavailableCount: 0,
    });
  });

  it('exibe os 4 KPIs, o gráfico de vendas por período e a tabela de eventos', async () => {
    render(<ExecutiveReport />);

    expect(screen.getByText('Dashboard Executivo')).toBeInTheDocument();
    expect(await screen.findByText('Ingressos vendidos')).toBeInTheDocument();
    expect(screen.getByText('580')).toBeInTheDocument();
    expect(screen.getByText('Receita')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*42\.680,00/)).toBeInTheDocument();
    expect(screen.getByText('Disponíveis')).toBeInTheDocument();
    expect(screen.getByText('548')).toBeInTheDocument();
    expect(screen.getByText('Em 1 evento ativo')).toBeInTheDocument();
    expect(screen.getByText('Reservas pendentes')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Aguardando pagamento')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Vendas por período' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7 dias' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '30 dias' })).toHaveAttribute('aria-pressed', 'false');

    expect(screen.getByRole('link', { name: 'Festival de Verão 2024' })).toHaveAttribute(
      'href',
      '/painel/ev-1',
    );
    expect(screen.getByText('15 Jan, 2024')).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Tech Conference SP' })).toHaveAttribute(
      'href',
      '/painel/ev-2',
    );
    expect(screen.getByText('22 Fev, 2024')).toBeInTheDocument();
    expect(screen.getByText('Pendente')).toBeInTheDocument();
  });

  it('alterna entre os períodos de 7 dias e 30 dias no gráfico', async () => {
    const user = userEvent.setup();
    render(<ExecutiveReport />);

    const btn30 = await screen.findByRole('button', { name: '30 dias' });
    await user.click(btn30);

    expect(btn30).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '7 dias' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('exibe estado vazio quando não há eventos', async () => {
    listReportsMock.mockResolvedValue({ items: [], unavailableCount: 0 });
    render(<ExecutiveReport />);

    expect(await screen.findByText('Nenhum evento encontrado')).toBeInTheDocument();
  });

  it('exibe alerta de erro e permite tentar novamente', async () => {
    const user = userEvent.setup();
    listReportsMock.mockRejectedValueOnce(new Error('Falha de rede'));
    listReportsMock.mockResolvedValueOnce({ items: sampleReports, unavailableCount: 0 });

    render(<ExecutiveReport />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Festival de Verão 2024')).toBeInTheDocument();
  });
});
