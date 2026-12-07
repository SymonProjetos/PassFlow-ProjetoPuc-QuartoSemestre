import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  listOrganizerEventReportsApi,
  type OrganizerEventReport,
} from '@/api/dashboard/list-organizer-event-reports.api';
import { EventStatus } from '@/utils/types/event.type';
import { FinancialReport } from '../FinancialReport';

jest.mock('@/api/dashboard/list-organizer-event-reports.api');

const listReportsMock = listOrganizerEventReportsApi as jest.MockedFunction<
  typeof listOrganizerEventReportsApi
>;

const sampleReports: OrganizerEventReport[] = [
  {
    event: {
      id: 'ev-1',
      title: 'Festival de Verão - Edição 10 Anos',
      startsAt: '2027-01-02T20:00:00.000Z',
      status: EventStatus.PUBLISHED,
      venue: { name: 'Arena PassFlow', city: 'São Paulo' },
      sectors: [
        { id: 'sec-pista', name: 'Pista Premium', capacity: 500, priceCents: 10000 },
        { id: 'sec-vip', name: 'Camarote VIP', capacity: 100, priceCents: 20000 },
      ],
    },
    dashboard: {
      eventId: 'ev-1',
      sales: [
        { sectorId: 'sec-pista', sold: 500, revenueCents: 5000000 },
        { sectorId: 'sec-vip', sold: 85, revenueCents: 1700000 },
      ],
      attendance: {
        issued: 1250,
        checkedIn: 1100,
        occupancyRate: 88,
        timeseries: [],
      },
      financial: {
        dailySales: [
          {
            date: '2026-05-10',
            sold: 585,
            revenueCents: 6700000,
            saleOrders: 300,
            processingFeesCents: 450000,
            feeOrders: 300,
          },
        ],
        dailyPaymentMethods: [
          { date: '2026-05-10', method: 'pix', orders: 200, revenueCents: 5025000 },
          { date: '2026-05-10', method: 'card_credit', orders: 100, revenueCents: 1675000 },
        ],
        dailySectorSales: [
          { date: '2026-05-10', sectorId: 'sec-pista', sold: 500, revenueCents: 5000000 },
          { date: '2026-05-10', sectorId: 'sec-vip', sold: 85, revenueCents: 1700000 },
        ],
        dailyRefunds: [],
        dailyPendingReservations: [],
      },
    },
  },
  {
    event: {
      id: 'ev-2',
      title: 'Teatro de São Paulo - O Fantasma da Ópera',
      startsAt: '2027-01-25T21:00:00.000Z',
      status: EventStatus.PUBLISHED,
      venue: { name: 'Teatro Municipal', city: 'São Paulo' },
      sectors: [
        { id: 'sec-plateia', name: 'Assento Fixo (Setor A)', capacity: 200, priceCents: 10000 },
      ],
    },
    dashboard: {
      eventId: 'ev-2',
      sales: [{ sectorId: 'sec-plateia', sold: 120, revenueCents: 1200000 }],
      attendance: {
        issued: 800,
        checkedIn: 760,
        occupancyRate: 95,
        timeseries: [],
      },
      financial: {
        dailySales: [
          {
            date: '2026-06-15',
            sold: 120,
            revenueCents: 7550000,
            saleOrders: 120,
            processingFeesCents: 1950000,
            feeOrders: 120,
          },
        ],
        dailyPaymentMethods: [
          { date: '2026-06-15', method: 'pix', orders: 80, revenueCents: 5662500 },
          { date: '2026-06-15', method: 'boleto', orders: 40, revenueCents: 1887500 },
        ],
        dailySectorSales: [
          { date: '2026-06-15', sectorId: 'sec-plateia', sold: 120, revenueCents: 1200000 },
        ],
        dailyRefunds: [],
        dailyPendingReservations: [],
      },
    },
  },
];

describe('Tela Relatórios Financeiros e Operacionais — /painel/relatorios', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listReportsMock.mockResolvedValue({
      items: sampleReports,
      unavailableCount: 0,
    });
  });

  it('exibe KPIs financeiros, métodos de pagamento, setores e tabela consolidada', async () => {
    render(<FinancialReport />);

    expect(screen.getByText('Relatórios Financeiros e Operacionais')).toBeInTheDocument();
    expect(await screen.findByText('Receita Bruta')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*142\.500,00/)).toBeInTheDocument();
    expect(screen.getByText('Taxas e Estornos')).toBeInTheDocument();
    expect(screen.getByText(/-\s*R\$\s*24\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('Receita Líquida')).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s*118\.500,00/)).toHaveLength(2);
    expect(screen.getAllByText(/1\.860/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/\/ 2\.050 emitidos/)).toBeInTheDocument();

    expect(screen.getByText('Distribuição de Métodos de Pagamento')).toBeInTheDocument();
    expect(screen.getByText('PIX')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Cartão de Crédito')).toBeInTheDocument();
    expect(screen.getByText('Boleto')).toBeInTheDocument();

    expect(screen.getByText('Desempenho por Categoria (Setores)')).toBeInTheDocument();
    expect(screen.getByText('Pista Premium')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('500 / 500 lugares')).toBeInTheDocument();
    expect(screen.getByText('Camarote VIP')).toBeInTheDocument();
    expect(screen.getByText('85%')).toBeInTheDocument();
    expect(screen.getByText('Assento Fixo (Setor A)')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();

    expect(screen.getByText('Pré-visualização para Exportação')).toBeInTheDocument();
    expect(screen.getByText('Exibindo resumo consolidado')).toBeInTheDocument();
    expect(screen.getByText('02/01/2027')).toBeInTheDocument();
    expect(screen.getByText('25/01/2027')).toBeInTheDocument();
    expect(screen.getByText('TOTAL CONSOLIDADO (PERÍODO)')).toBeInTheDocument();
  });

  it('filtra por evento e exibe erro quando intervalo de datas é inválido', async () => {
    const user = userEvent.setup();
    render(<FinancialReport />);

    await screen.findByRole('option', { name: 'Festival de Verão - Edição 10 Anos' });
    const eventSelect = screen.getByLabelText('Evento');
    await user.selectOptions(eventSelect, 'ev-1');

    expect(screen.getByText(/R\$\s*67\.000,00/)).toBeInTheDocument();
    expect(screen.queryByText('Assento Fixo (Setor A)')).not.toBeInTheDocument();

    const startInput = screen.getByLabelText('Data inicial');
    const endInput = screen.getByLabelText('Data final');
    await user.type(startInput, '2026-07-01');
    await user.type(endInput, '2026-06-01');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A data inicial deve ser anterior ou igual à data final.',
    );
  });
});
