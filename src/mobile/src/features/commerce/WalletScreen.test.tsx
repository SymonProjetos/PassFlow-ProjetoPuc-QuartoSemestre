import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/services/api';
import type { OrderRecord, TicketRecord } from '@/services/commerce';
import type { EventSummary } from '@/services/events';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockListTickets = jest.fn();
const mockListOrders = jest.fn();
const mockGetEvent = jest.fn();
const mockTransferTicket = jest.fn();
const mockRequestRefund = jest.fn();

let mockSearchParams: Record<string, string | undefined> = {};
let mockUser: { id: string; name: string; email: string; role: string } | null = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: 'customer',
};

jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text } = require('react-native');
    return <Text>Redirect:{href}</Text>;
  },
  Stack: () => null,
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
  },
  useLocalSearchParams: () => mockSearchParams,
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ loading: false, user: mockUser }),
}));
jest.mock('@/services/commerce', () => ({
  listTickets: () => mockListTickets(),
  listOrders: () => mockListOrders(),
  transferTicket: (...args: unknown[]) => mockTransferTicket(...args),
  requestRefund: (...args: unknown[]) => mockRequestRefund(...args),
}));
jest.mock('@/services/events', () => ({
  getEvent: (...args: unknown[]) => mockGetEvent(...args),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import CarteiraLayout from '@/app/carteira/_layout';
import WalletScreen from './WalletScreen';

const EVENT: EventSummary = {
  id: 'evt-1',
  title: 'O Auto da Compadecida',
  category: 'Teatros',
  kind: 'seated',
  startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  venue: { name: 'Teatro Bradesco Rio', city: 'Barra da Tijuca' },
  sectors: [{ id: 'sec-1', name: 'Fila A', capacity: 40, priceCents: 12000 }],
};

const VALID_TICKET: TicketRecord = {
  id: 't1',
  code: 'A1B2C3D4E5F6',
  orderId: 'ord-1',
  eventId: 'evt-1',
  sectorId: 'sec-1',
  seatId: 'A2',
  status: 'valid',
  usedAt: null,
  createdAt: '2026-11-01T14:00:00.000Z',
};

const PAID_ORDER: OrderRecord = {
  id: 'ord-12345678',
  reservationId: 'res-1',
  status: 'paid',
  totalCents: 12000,
  paymentUrl: null,
  paidAt: '2026-11-01T14:00:00.000Z',
  createdAt: '2026-11-01T13:55:00.000Z',
  refundedAt: null,
  items: [{ eventId: 'evt-1', sectorId: 'sec-1', seatId: 'A2', quantity: 1, unitPriceCents: 12000 }],
};

const CANCELLED_ORDER: OrderRecord = {
  ...PAID_ORDER,
  id: 'ord-87654321',
  status: 'cancelled',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams = {};
  mockUser = {
    id: 'u1',
    name: 'Mariana Lopes',
    email: 'mariana@email.com',
    role: 'customer',
  };
  mockListTickets.mockResolvedValue([VALID_TICKET]);
  mockListOrders.mockResolvedValue([PAID_ORDER, CANCELLED_ORDER]);
  mockGetEvent.mockResolvedValue(EVENT);
  mockTransferTicket.mockResolvedValue({ ...VALID_TICKET });
  mockRequestRefund.mockResolvedValue({ ...PAID_ORDER, status: 'refunded', refundedAt: '2026-11-24T12:00:00.000Z' });
});

describe('Carteira, Transferência e Reembolso (Aula 0, RF-115, RF-116, RF-120)', () => {
  it('protege /carteira redirecionando usuário não autenticado para /login', async () => {
    mockUser = null;
    await render(<CarteiraLayout />);
    expect(screen.getByText('Redirect:/login')).toBeTruthy();
  });

  it('mantém ingressos e pedidos visíveis mesmo quando getEvent falha', async () => {
    mockGetEvent.mockRejectedValue(new ApiError(503, 'Catalog fora do ar'));
    await render(<WalletScreen />);

    expect(await screen.findByText('Local indisponível')).toBeTruthy();
    expect(screen.getByText('Abrir QR Code')).toBeTruthy();

    await fireEvent.press(screen.getByText('Pedidos'));
    expect(await screen.findAllByText('Pedido')).toHaveLength(2);
  });

  it('navega para /carteira/[id] ao tocar em Abrir QR Code', async () => {
    await render(<WalletScreen />);
    await fireEvent.press(await screen.findByText('Abrir QR Code'));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/carteira/[id]',
      params: { id: 't1' },
    });
  });

  it('valida e-mail, bloqueia autotransferência, trata 404 no modal e comunica e-mail no sucesso (RF-115 / RF-120)', async () => {
    await render(<WalletScreen />);
    await fireEvent.press(await screen.findByText('Transferir Ingresso'));

    expect(
      await screen.findByText(/o destinatário receberá um aviso por e-mail em instantes/),
    ).toBeTruthy();

    const emailInput = screen.getByPlaceholderText('E-mail do destinatário');

    // E-mail inválido
    await fireEvent.changeText(emailInput, 'invalido');
    await fireEvent.press(screen.getByText('Confirmar transferência'));
    expect(await screen.findByText('Informe um e-mail válido para o destinatário.')).toBeTruthy();
    expect(mockTransferTicket).not.toHaveBeenCalled();

    // Autotransferência
    await fireEvent.changeText(emailInput, '  MARIANA@email.com ');
    await fireEvent.press(screen.getByText('Confirmar transferência'));
    expect(
      await screen.findByText('Você não pode transferir o ingresso para o seu próprio e-mail.'),
    ).toBeTruthy();
    expect(mockTransferTicket).not.toHaveBeenCalled();

    // Erro 404 do backend dentro do modal
    mockTransferTicket.mockRejectedValueOnce(new ApiError(404, 'Usuário não encontrado'));
    await fireEvent.changeText(emailInput, 'novo@email.com');
    await fireEvent.press(screen.getByText('Confirmar transferência'));
    expect(
      await screen.findByText(
        'Destinatário não encontrado. Confira se o e-mail possui cadastro no PassFlow.',
      ),
    ).toBeTruthy();

    // Sucesso
    await fireEvent.changeText(emailInput, ' amigo@email.com ');
    await fireEvent.press(screen.getByText('Confirmar transferência'));

    await waitFor(() => {
      expect(mockTransferTicket).toHaveBeenCalledWith('t1', 'amigo@email.com');
    });
    expect(
      await screen.findByText(
        'Ingresso transferido com sucesso. O destinatário receberá um aviso por e-mail em instantes.',
      ),
    ).toBeTruthy();
  });

  it('gerencia aba Pedidos e fluxo de reembolso com ConfirmModal (RF-116 / RF-120)', async () => {
    await render(<WalletScreen />);
    await fireEvent.press(screen.getByText('Pedidos'));

    // Apenas o pedido pago exibe "Solicitar reembolso"
    const refundButtons = await screen.findAllByText('Solicitar reembolso');
    expect(refundButtons).toHaveLength(1);

    // Cancelar o modal não chama requestRefund
    await fireEvent.press(refundButtons[0]);
    expect(await screen.findByText('Solicitar reembolso?')).toBeTruthy();
    expect(
      screen.getByText(/Você receberá a confirmação por e-mail em instantes/),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Voltar'));
    expect(mockRequestRefund).not.toHaveBeenCalled();

    // Erro 400 dentro do modal preserva o pedido como Pago
    mockRequestRefund.mockRejectedValueOnce(
      new ApiError(400, 'Reembolso permitido apenas até 24h antes do evento.'),
    );
    await fireEvent.press(screen.getByText('Solicitar reembolso'));
    await fireEvent.press(screen.getByText('Confirmar solicitação'));
    expect(
      await screen.findByText('Reembolso permitido apenas até 24h antes do evento.'),
    ).toBeTruthy();
    expect(screen.getByText('Pago')).toBeTruthy();

    // Confirmação com sucesso atualiza status para Reembolsado e exibe aviso assíncrono + e-mail
    mockListOrders.mockResolvedValue([
      { ...PAID_ORDER, status: 'refunded' },
      CANCELLED_ORDER,
    ]);
    await fireEvent.press(screen.getByText('Confirmar solicitação'));

    await waitFor(() => {
      expect(mockRequestRefund).toHaveBeenCalledWith('ord-12345678');
    });
    expect(
      await screen.findByText(
        'Reembolso solicitado com sucesso. Os ingressos vinculados serão cancelados em instantes e você receberá a confirmação por e-mail em instantes.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Reembolsado')).toBeTruthy();
  });

  it('oculta ingressos de eventos cujo horário de término já passou da aba Próximos e os move para Passados', async () => {
    const pastEvent: EventSummary = {
      ...EVENT,
      id: 'evt-past',
      title: 'Show de Ontem',
      startsAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    };
    const pastTicket: TicketRecord = {
      ...VALID_TICKET,
      id: 't-past',
      eventId: 'evt-past',
    };

    mockListTickets.mockResolvedValueOnce([VALID_TICKET, pastTicket]);
    mockGetEvent.mockImplementation(async (id: string) =>
      id === 'evt-past' ? pastEvent : EVENT,
    );

    await render(<WalletScreen />);

    expect(await screen.findByText('O Auto da Compadecida')).toBeTruthy();
    expect(screen.queryByText('Show de Ontem')).toBeNull();

    await fireEvent.press(screen.getByText('Passados'));
    expect(await screen.findByText('Show de Ontem')).toBeTruthy();
    expect(screen.getByText('Evento encerrado')).toBeTruthy();
    expect(screen.queryByText('Abrir QR Code')).toBeNull();
    expect(screen.queryByText('Transferir Ingresso')).toBeNull();
  });

  it('move automaticamente o ingresso de Próximos para Passados ao passar do horário de término', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    try {
      const baseNow = Date.now();
      const endingSoonEvent: EventSummary = {
        ...EVENT,
        id: 'evt-ending',
        title: 'Show Encerrando Agora',
        startsAt: new Date(baseNow - 2 * 60 * 60 * 1000).toISOString(),
        endsAt: new Date(baseNow + 5_000).toISOString(),
      };
      mockListTickets.mockResolvedValueOnce([{ ...VALID_TICKET, eventId: 'evt-ending' }]);
      mockGetEvent.mockResolvedValueOnce(endingSoonEvent);

      await render(<WalletScreen />);

      expect(await screen.findByText('Show Encerrando Agora')).toBeTruthy();
      expect(screen.getByText('Abrir QR Code')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(6_000);
      });

      expect(screen.queryByText('Show Encerrando Agora')).toBeNull();
      expect(screen.getByText('Você ainda não tem ingressos próximos.')).toBeTruthy();

      await fireEvent.press(screen.getByText('Passados'));
      expect(await screen.findByText('Show Encerrando Agora')).toBeTruthy();
      expect(screen.getByText('Evento encerrado')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});
