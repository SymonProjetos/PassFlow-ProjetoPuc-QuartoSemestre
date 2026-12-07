import { AxiosError, type AxiosResponse } from 'axios';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock, setSearchParams } from '@/test-utils/router-mock';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { getEventApi } from '@/api/event/get-event.api';
import { listMyOrdersApi } from '@/api/orders/list-my-orders.api';
import { refundOrderApi } from '@/api/orders/refund-order.api';
import { listMyTicketsApi } from '@/api/tickets/list-my-tickets.api';
import { transferTicketApi } from '@/api/tickets/transfer-ticket.api';
import { RequireAuth } from '@/components/RequireAuth';
import { AuthProvider } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import { EventStatus, type EventSummary } from '@/utils/types/event.type';
import { OrderStatus, type Order } from '@/utils/types/order.type';
import { TicketStatus } from '@/utils/types/ticket.type';
import { WalletPage } from '../WalletPage';

jest.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="qr-code-svg" data-value={value} role="img" aria-label="QR Code de acesso ao evento" />
  ),
}));

jest.mock('@/api/auth/check-session.api');
jest.mock('@/api/auth/logout.api');
jest.mock('@/api/event/get-event.api');
jest.mock('@/api/tickets/list-my-tickets.api');
jest.mock('@/api/tickets/transfer-ticket.api');
jest.mock('@/api/orders/list-my-orders.api');
jest.mock('@/api/orders/refund-order.api');

const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;
const logoutApiMock = logoutApi as jest.MockedFunction<typeof logoutApi>;
const getEventApiMock = getEventApi as jest.MockedFunction<typeof getEventApi>;
const listMyTicketsApiMock = listMyTicketsApi as jest.MockedFunction<typeof listMyTicketsApi>;
const transferTicketApiMock = transferTicketApi as jest.MockedFunction<typeof transferTicketApi>;
const listMyOrdersApiMock = listMyOrdersApi as jest.MockedFunction<typeof listMyOrdersApi>;
const refundOrderApiMock = refundOrderApi as jest.MockedFunction<typeof refundOrderApi>;

const clienteAutenticado = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: UserRole.CUSTOMER,
  document: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

const mockEvent: EventSummary = {
  id: 'ev1',
  title: 'Festival PassFlow 2026',
  startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  status: EventStatus.PUBLISHED,
  venue: { name: 'Esplanada Mineirão', city: 'Belo Horizonte' },
  sectors: [{ id: 'sec1', name: 'Pista VIP' }],
};

const mockSeatedEvent: EventSummary = {
  id: 'ev2',
  title: 'O Auto da Compadecida',
  startsAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
  status: EventStatus.PUBLISHED,
  kind: 'seated',
  venue: { name: 'Teatro Bradesco Rio', city: 'Barra da Tijuca' },
  sectors: [{ id: 'sec-plateia', name: 'Plateia' }],
};

const mockTickets = [
  {
    id: 'tkt1',
    code: 'ABCDEF1234567890',
    issueKey: 'ord1:0:0',
    orderId: 'ord1',
    userId: 'u1',
    eventId: 'ev1',
    sectorId: 'sec1',
    seatId: null,
    status: TicketStatus.VALID,
    createdAt: '2026-10-25T14:00:00.000Z',
  },
];

const mockSeatedTickets = [
  {
    id: 'tkt-s1',
    code: 'A1B2C3D4E5F6',
    issueKey: 'ord-seat:0:0',
    orderId: 'ord-seat',
    userId: 'u1',
    eventId: 'ev2',
    sectorId: 'sec-plateia',
    seatId: 'A-2',
    status: TicketStatus.VALID,
    createdAt: '2026-10-25T14:00:00.000Z',
  },
  {
    id: 'tkt-s2',
    code: 'Z9Y8X7W6V5U4',
    issueKey: 'ord-seat:0:1',
    orderId: 'ord-seat',
    userId: 'u1',
    eventId: 'ev2',
    sectorId: 'sec-plateia',
    seatId: 'A-3',
    status: TicketStatus.VALID,
    createdAt: '2026-10-25T14:00:00.000Z',
  },
];

const mockOrders: Order[] = [
  {
    id: 'ord1',
    userId: 'u1',
    reservationId: 'res1',
    status: OrderStatus.PAID,
    totalCents: 15000,
    paidAt: '2026-10-25T14:00:00.000Z',
    items: [
      {
        eventId: 'ev1',
        sectorId: 'sec1',
        seatId: 'A-12',
        quantity: 1,
        unitPriceCents: 15000,
      },
    ],
    createdAt: '2026-10-25T13:58:00.000Z',
  },
  {
    id: 'ord2',
    userId: 'u1',
    reservationId: 'res2',
    status: OrderStatus.PENDING_PAYMENT,
    totalCents: 15000,
    paymentUrl: 'https://checkout.stripe.com/c/pay/cs_test_999',
    items: [
      {
        eventId: 'ev1',
        sectorId: 'sec1',
        seatId: null,
        quantity: 1,
        unitPriceCents: 15000,
      },
    ],
    createdAt: '2026-10-26T10:00:00.000Z',
  },
  {
    id: 'ord3',
    userId: 'u1',
    reservationId: 'res3',
    status: OrderStatus.CANCELLED,
    totalCents: 15000,
    items: [],
    createdAt: '2026-10-20T10:00:00.000Z',
  },
];

function renderWalletPage() {
  return render(
    <AuthProvider>
      <RequireAuth>
        <WalletPage />
      </RequireAuth>
    </AuthProvider>,
  );
}

describe('Meus Ingressos & Histórico de Pedidos (RF-113, RF-115, RF-116, RF-120)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setSearchParams('');
    logoutApiMock.mockResolvedValue();
    checkSessionApiMock.mockResolvedValue(clienteAutenticado);
    getEventApiMock.mockImplementation(async (id: string) =>
      id === 'ev2' ? mockSeatedEvent : mockEvent,
    );
    listMyTicketsApiMock.mockResolvedValue(mockTickets);
    listMyOrdersApiMock.mockResolvedValue(mockOrders);
  });

  it('renderiza cabeçalho, cards horizontais agrupados, deduplica evento e não expõe segredo na lista (RF-113)', async () => {
    listMyTicketsApiMock.mockResolvedValue([...mockSeatedTickets, ...mockTickets]);
    renderWalletPage();

    expect(
      await screen.findByText('Gerencie seus ingressos e acesse os QR Codes para entrada.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Meus Ingressos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próximos' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Passados' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('tab', { name: /Histórico de Pedidos/i })).toBeInTheDocument();

    expect(screen.getByText('O Auto da Compadecida')).toBeInTheDocument();
    expect(screen.getByText('Teatro Bradesco Rio - Barra da Tijuca')).toBeInTheDocument();
    expect(screen.getByText('FILA A')).toBeInTheDocument();
    expect(screen.getByText('Nº 2 e 3')).toBeInTheDocument();
    expect(screen.getByText('2 Ingressos')).toBeInTheDocument();

    expect(screen.getByText('Festival PassFlow 2026')).toBeInTheDocument();
    expect(screen.getByText('Esplanada Mineirão - Belo Horizonte')).toBeInTheDocument();
    expect(screen.getByText('SETOR')).toBeInTheDocument();
    expect(screen.getByText('Pista VIP')).toBeInTheDocument();
    expect(screen.getByText('1 Ingresso')).toBeInTheDocument();

    // Ticket e pedidos compartilham ev1 -> apenas 1 chamada GET /events/ev1
    expect(getEventApiMock).toHaveBeenCalledWith('ev1');
    expect(getEventApiMock).toHaveBeenCalledWith('ev2');
    expect(getEventApiMock).toHaveBeenCalledTimes(2);

    // Código do ingresso não é exposto antes de abrir o modal
    expect(screen.queryByText(/ABCDEF1234567890/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ABCD - EF12/)).not.toBeInTheDocument();
  });

  it('abre o modal de QR Code com código formatado, seletor entre múltiplos ingressos e botão Fechar (RF-114)', async () => {
    const user = userEvent.setup();
    listMyTicketsApiMock.mockResolvedValue(mockSeatedTickets);
    renderWalletPage();

    const qrBtn = await screen.findByRole('button', { name: 'Abrir QR Code' });
    await user.click(qrBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'O Auto da Compadecida' })).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'QR Code de acesso ao evento' })).toHaveAttribute(
      'data-value',
      'A1B2C3D4E5F6',
    );
    expect(within(dialog).getByText('CÓDIGO DO INGRESSO')).toBeInTheDocument();
    expect(within(dialog).getByText('A1B2 - C3D4 - E5F6')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'FILA A - Nº 3' }));
    expect(within(dialog).getByRole('img', { name: 'QR Code de acesso ao evento' })).toHaveAttribute(
      'data-value',
      'Z9Y8X7W6V5U4',
    );
    expect(within(dialog).getByText('Z9Y8 - X7W6 - V5U4')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('fluxo de transferência para ingresso único vai direto para Destinatário, valida e-mail e conclui (RF-115)', async () => {
    const user = userEvent.setup();
    transferTicketApiMock.mockResolvedValue({
      ...mockTickets[0],
      userId: 'u2',
    });

    renderWalletPage();

    await user.click(await screen.findByRole('button', { name: 'Transferir Ingresso' }));
    const dialog = screen.getByRole('dialog', { name: 'Destinatário' });

    const emailInput = within(dialog).getByPlaceholderText('E-mail do destinatário');
    await user.type(emailInput, 'mariana@email.com');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar Transferência' }));

    expect(
      await within(dialog).findByText('Você não pode transferir um ingresso para o seu próprio e-mail'),
    ).toBeInTheDocument();
    expect(transferTicketApiMock).not.toHaveBeenCalled();

    await user.clear(emailInput);
    await user.type(emailInput, 'colega@email.com');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar Transferência' }));

    await waitFor(() => {
      expect(transferTicketApiMock).toHaveBeenCalledWith('tkt1', {
        recipientEmail: 'colega@email.com',
      });
    });

    expect(await screen.findByRole('heading', { name: 'Transferência Concluída!' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('fluxo de transferência para múltiplos ingressos passa por Selecionar Ingressos, Voltar e Destinatário (RF-115)', async () => {
    const user = userEvent.setup();
    listMyTicketsApiMock.mockResolvedValue(mockSeatedTickets);
    transferTicketApiMock.mockResolvedValue({
      ...mockSeatedTickets[0],
      userId: 'u2',
    });

    renderWalletPage();

    await user.click(await screen.findByRole('button', { name: 'Transferir Ingresso' }));
    const dialog = screen.getByRole('dialog', { name: 'Selecionar Ingressos' });

    const continueButton = within(dialog).getByRole('button', { name: 'Continuar' });
    expect(continueButton).toBeDisabled();

    await user.click(within(dialog).getByLabelText(/FILA A - Nº 2/i));
    expect(continueButton).toBeEnabled();
    await user.click(continueButton);

    expect(within(dialog).getByRole('heading', { name: 'Destinatário' })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Voltar' }));
    expect(within(dialog).getByRole('heading', { name: 'Selecionar Ingressos' })).toBeInTheDocument();

    await user.click(within(dialog).getByLabelText(/FILA A - Nº 3/i));
    await user.click(within(dialog).getByRole('button', { name: 'Continuar' }));

    await user.type(within(dialog).getByPlaceholderText('E-mail do destinatário'), 'amigo@email.com');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar Transferência' }));

    await waitFor(() => {
      expect(transferTicketApiMock).toHaveBeenCalledTimes(2);
      expect(transferTicketApiMock).toHaveBeenNthCalledWith(1, 'tkt-s1', {
        recipientEmail: 'amigo@email.com',
      });
      expect(transferTicketApiMock).toHaveBeenNthCalledWith(2, 'tkt-s2', {
        recipientEmail: 'amigo@email.com',
      });
    });

    expect(await screen.findByRole('heading', { name: 'Transferência Concluída!' })).toBeInTheDocument();
    expect(
      screen.getByText('Os ingressos foram enviados com sucesso e serão removidos da sua conta.'),
    ).toBeInTheDocument();
  });

  it('exibe aviso de sucesso ao retornar do detalhe do ingresso com ?transferido=1 (RF-115 / RF-120)', async () => {
    setSearchParams('transferido=1');
    renderWalletPage();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/Ingresso transferido com sucesso/i);
    expect(alerta).toHaveTextContent(/destinatário receberá um aviso por e-mail/i);
  });

  it('exibe ingressos passados na aba Passados com botão QR Code Indisponível desabilitado', async () => {
    const user = userEvent.setup();
    const eventoPassado: EventSummary = {
      ...mockEvent,
      id: 'ev-past',
      title: 'Festival de Outono de 2026',
      startsAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    };
    const ticketPassado = {
      ...mockTickets[0],
      id: 'tkt-past',
      eventId: 'ev-past',
    };

    listMyTicketsApiMock.mockResolvedValue([...mockTickets, ticketPassado]);
    getEventApiMock.mockImplementation(async (id: string) =>
      id === 'ev-past' ? eventoPassado : mockEvent,
    );

    renderWalletPage();

    expect(await screen.findByText('Festival PassFlow 2026')).toBeInTheDocument();
    expect(screen.queryByText('Festival de Outono de 2026')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Passados' }));
    expect(await screen.findByText('Festival de Outono de 2026')).toBeInTheDocument();

    const unavailableButton = screen.getByRole('button', { name: 'QR Code Indisponível' });
    expect(unavailableButton).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Abrir QR Code' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Transferir Ingresso' })).not.toBeInTheDocument();
  });

  it('move automaticamente o ingresso de Próximos para Passados ao passar do horário de término', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      const baseNow = Date.now();
      const eventoExpirando: EventSummary = {
        ...mockEvent,
        id: 'ev-soon',
        title: 'Show Acabando Agora',
        startsAt: new Date(baseNow - 2 * 60 * 60 * 1000).toISOString(),
        endsAt: new Date(baseNow + 5_000).toISOString(),
      };
      listMyTicketsApiMock.mockResolvedValue([{ ...mockTickets[0], eventId: 'ev-soon' }]);
      getEventApiMock.mockResolvedValue(eventoExpirando);

      renderWalletPage();

      expect(await screen.findByText('Show Acabando Agora')).toBeInTheDocument();

      await act(async () => {
        jest.advanceTimersByTime(6_000);
      });

      expect(screen.queryByText('Show Acabando Agora')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Passados' }));
      expect(await screen.findByText('Show Acabando Agora')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'QR Code Indisponível' })).toBeDisabled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('exibe o botão de reembolso apenas para pedidos PAID na aba Histórico de Pedidos e confirma o estorno (RF-116 / RF-120)', async () => {
    const user = userEvent.setup();
    refundOrderApiMock.mockResolvedValue({
      ...mockOrders[0],
      status: OrderStatus.REFUNDED,
    });

    renderWalletPage();

    const ordersTab = await screen.findByRole('tab', { name: /Histórico de Pedidos/i });
    await user.click(ordersTab);

    expect(await screen.findByText(/Pedido #ord1/i)).toBeInTheDocument();
    expect(screen.getAllByText('Festival PassFlow 2026').length).toBeGreaterThanOrEqual(1);

    const botoesReembolso = screen.getAllByRole('button', { name: /Solicitar Reembolso/i });
    expect(botoesReembolso).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Continuar Pagamento/i })).toBeInTheDocument();

    await user.click(botoesReembolso[0]);
    const dialogo = screen.getByRole('dialog', { name: 'Solicitar cancelamento e reembolso' });
    expect(within(dialogo).getByText(/24 horas/i)).toBeInTheDocument();
    expect(within(dialogo).getByText(/confirmação do reembolso por e-mail/i)).toBeInTheDocument();

    await user.click(within(dialogo).getByRole('button', { name: 'Confirmar reembolso' }));

    await waitFor(() => {
      expect(refundOrderApiMock).toHaveBeenCalledWith('ord1');
    });
    expect(await screen.findByText(/Reembolso confirmado/i)).toBeInTheDocument();
  });

  it('exibe erro 400 do backend (ex.: menos de 24h) no diálogo de reembolso e mantém o pedido Pago (RF-116)', async () => {
    const user = userEvent.setup();
    setSearchParams('aba=pedidos');

    const erro400 = new AxiosError(
      'Bad Request',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        data: {
          statusCode: 400,
          message: 'O cancelamento deve ser feito com pelo menos 24 horas de antecedência',
        },
      } as AxiosResponse,
    );
    refundOrderApiMock.mockRejectedValue(erro400);

    renderWalletPage();

    await user.click(await screen.findByRole('button', { name: /Solicitar Reembolso/i }));
    await user.click(screen.getByRole('button', { name: 'Confirmar reembolso' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(
      'O cancelamento deve ser feito com pelo menos 24 horas de antecedência',
    );
    expect(screen.getByText('Pago')).toBeInTheDocument();
  });

  it('cancelar o diálogo de reembolso não chama a API e mantém degradação graciosa se o catálogo falhar', async () => {
    const user = userEvent.setup();
    setSearchParams('aba=pedidos');
    getEventApiMock.mockRejectedValue(new Error('Catálogo fora do ar'));

    renderWalletPage();

    expect((await screen.findAllByText('ev1')).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Solicitar Reembolso/i }));
    await user.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(
      screen.queryByRole('dialog', { name: 'Solicitar cancelamento e reembolso' }),
    ).not.toBeInTheDocument();
    expect(refundOrderApiMock).not.toHaveBeenCalled();
  });

  it('redireciona visitante anônimo para /login?redirect=1', async () => {
    checkSessionApiMock.mockResolvedValue(null);
    renderWalletPage();

    await waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith('/login?redirect=1');
    });
    expect(listMyOrdersApiMock).not.toHaveBeenCalled();
  });
});
