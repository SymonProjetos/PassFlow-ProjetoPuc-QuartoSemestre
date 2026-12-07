import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { listOrganizerSalesApi } from '@/api/dashboard/list-organizer-sales.api';
import type { OrganizerSalesResponse, SaleOrderRecord } from '@/utils/types/dashboard.type';
import { SalesManagement } from '../SalesManagement';

jest.mock('@/api/dashboard/list-organizer-sales.api');

const listSalesMock = listOrganizerSalesApi as jest.MockedFunction<typeof listOrganizerSalesApi>;

function makeOrder(overrides: Partial<SaleOrderRecord> = {}): SaleOrderRecord {
  return {
    id: '6650f0c2a1b2c3d418201001',
    orderNumber: '18201001',
    customer: { id: 'u-1', name: 'Amelia Cannoz', email: 'amelia.c@email.com' },
    event: { id: 'ev-1', title: 'Festival de Verão', startsAt: '2027-01-02T20:00:00.000Z', status: 'published' },
    items: [
      {
        sectorId: 'sec-1',
        sectorName: 'Pista - Lote 1',
        seatId: null,
        quantity: 1,
        unitPriceCents: 5000,
      },
    ],
    ticketLabel: 'Pista - Lote 1',
    quantity: 1,
    totalCents: 5000,
    paymentMethod: 'pix',
    paymentReference: 'pi_1',
    status: 'paid',
    createdAt: '2027-01-02T13:01:00.000Z',
    paidAt: '2027-01-02T13:01:00.000Z',
    ...overrides,
  };
}

const sampleResponse: OrganizerSalesResponse = {
  summary: {
    soldTickets: 1284,
    approvedOrders: 347,
    availableTickets: 516,
    pendingReservations: 89,
    totalOrders: 436,
    totalCapacity: 1800,
    activeEvents: 2,
    trends: {
      soldTicketsPct: 12.4,
      approvedOrdersPct: 8.1,
      pendingReservationsPct: 5.7,
    },
  },
  events: [
    { id: 'ev-1', title: 'Festival de Verão', startsAt: '2027-01-02T20:00:00.000Z', status: 'published' },
    { id: 'ev-2', title: 'Show de Rock', startsAt: '2027-01-08T21:00:00.000Z', status: 'published' },
  ],
  items: [
    makeOrder(),
    makeOrder({
      id: '6650f0c2a1b2c3d418201002',
      orderNumber: '18201002',
      customer: { id: 'u-2', name: 'Lucas Andrade', email: 'lucas@email.com' },
      event: { id: 'ev-2', title: 'Show de Rock', startsAt: '2027-01-08T21:00:00.000Z', status: 'published' },
      ticketLabel: 'Camarote - Lote 2',
      totalCents: 18000,
      paymentMethod: 'card_credit',
      paymentReference: null,
      status: 'pending_payment',
      paidAt: null,
    }),
    makeOrder({
      id: '6650f0c2a1b2c3d418201003',
      orderNumber: '18201003',
      customer: { id: 'u-3', name: 'Guilherme Santos', email: 'guilhermesa@email.com' },
      ticketLabel: 'Passaporte Diário',
      totalCents: 25000,
      paymentMethod: 'boleto',
      paymentReference: 'pi_pending_3',
      status: 'pending_payment',
      paidAt: null,
    }),
  ],
  unavailableEventsCount: 0,
};

describe('Tela Gestão de Vendas — /painel/vendas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listSalesMock.mockResolvedValue(sampleResponse);
  });

  it('exibe os 4 KPIs, pedidos com cliente, ingresso, pagamento e status', async () => {
    render(<SalesManagement />);

    expect(await screen.findByText('1.284')).toBeInTheDocument();
    expect(screen.getByText('347')).toBeInTheDocument();
    expect(screen.getByText('516')).toBeInTheDocument();
    expect(screen.getByText('89')).toBeInTheDocument();

    expect(screen.getByText('18201001')).toBeInTheDocument();
    expect(screen.getByText('Amelia Cannoz')).toBeInTheDocument();
    expect(screen.getByText('amelia.c@email.com')).toBeInTheDocument();
    expect(screen.getByText('Concluído')).toBeInTheDocument();

    expect(screen.getByText('Lucas Andrade')).toBeInTheDocument();
    expect(screen.getByText('Pendente')).toBeInTheDocument();

    expect(screen.getByText('Guilherme Santos')).toBeInTheDocument();
    expect(screen.getByText('Em Processamento')).toBeInTheDocument();
    expect(screen.getByText('Mostrando 3 de 3 pedidos')).toBeInTheDocument();
  });

  it('filtra pedidos pela busca e pelo painel de filtros', async () => {
    const user = userEvent.setup();
    render(<SalesManagement />);

    await screen.findByText('Amelia Cannoz');

    const searchInput = screen.getByLabelText('Buscar por pedido, cliente ou ingresso');
    await user.type(searchInput, 'Lucas');

    expect(screen.getByText('Lucas Andrade')).toBeInTheDocument();
    expect(screen.queryByText('Amelia Cannoz')).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.click(screen.getByRole('button', { name: /Filtros/i }));

    await user.selectOptions(screen.getByLabelText('Status'), 'processing');
    expect(screen.getByText('Guilherme Santos')).toBeInTheDocument();
    expect(screen.queryByText('Amelia Cannoz')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getByText('Amelia Cannoz')).toBeInTheDocument();
    expect(screen.getByText('Lucas Andrade')).toBeInTheDocument();
  });

  it('pagina quando há mais de 10 pedidos e abre modal de detalhes do pedido', async () => {
    const user = userEvent.setup();
    const manyOrders = Array.from({ length: 12 }, (_, idx) =>
      makeOrder({
        id: `6650f0c2a1b2c3d4182010${String(idx + 10)}`,
        orderNumber: `182010${String(idx + 10)}`,
        customer: {
          id: `u-${idx}`,
          name: `Cliente ${idx + 1}`,
          email: `cliente${idx + 1}@email.com`,
        },
      }),
    );

    listSalesMock.mockResolvedValue({
      ...sampleResponse,
      items: manyOrders,
    });

    render(<SalesManagement />);

    expect(await screen.findByText('Cliente 1')).toBeInTheDocument();
    expect(screen.queryByText('Cliente 11')).not.toBeInTheDocument();
    expect(screen.getByText('Mostrando 1–10 de 12 pedidos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByText('Cliente 11')).toBeInTheDocument();
    expect(screen.queryByText('Cliente 1')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ações do pedido 18201020' }));
    await user.click(screen.getByRole('menuitem', { name: 'Ver detalhes' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Pedido #18201020')).toBeInTheDocument();
    expect(within(dialog).getByText('Cliente 11')).toBeInTheDocument();
  });

  it('exibe estado vazio e trata erro com botão de tentar novamente', async () => {
    const user = userEvent.setup();
    listSalesMock.mockRejectedValueOnce(new Error('Erro de rede'));
    listSalesMock.mockResolvedValueOnce({
      ...sampleResponse,
      items: [],
    });

    render(<SalesManagement />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Nenhuma venda registrada')).toBeInTheDocument();
  });
});
