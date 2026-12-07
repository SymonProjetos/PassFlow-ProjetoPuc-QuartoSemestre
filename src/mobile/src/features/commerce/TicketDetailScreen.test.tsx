import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { ApiError } from '@/services/api';
import type { TicketRecord } from '@/services/commerce';

const mockReplace = jest.fn();
const mockGetTicket = jest.fn();
const mockGetEvent = jest.fn();
const mockTransferTicket = jest.fn();

let appStateListener: ((state: AppStateStatus) => void) | null = null;

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
  },
  useLocalSearchParams: () => ({ id: 't1' }),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Mariana Lopes', email: 'mariana@email.com', role: 'customer' },
  }),
}));
jest.mock('@/services/commerce', () => ({
  getTicket: (...args: unknown[]) => mockGetTicket(...args),
  transferTicket: (...args: unknown[]) => mockTransferTicket(...args),
}));
jest.mock('@/services/events', () => ({
  getEvent: (...args: unknown[]) => mockGetEvent(...args),
}));
jest.mock('react-native-qrcode-svg', () => {
  const { View } = require('react-native');
  return function MockQRCode({ value }: { value: string }) {
    return <View testID="ticket-qr-svg" accessibilityLabel={value} />;
  };
});
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import TicketDetailScreen from './TicketDetailScreen';

const BASE_TICKET: TicketRecord = {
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

const EVENT = {
  id: 'evt-1',
  title: 'O Auto da Compadecida',
  category: 'Teatros',
  kind: 'seated' as const,
  startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  venue: { name: 'Teatro Bradesco Rio', city: 'Rio de Janeiro' },
  sectors: [{ id: 'sec-1', name: 'Fila A', capacity: 40, priceCents: 12000 }],
};

beforeEach(() => {
  jest.clearAllMocks();
  appStateListener = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, handler) => {
    appStateListener = handler;
    return { remove: jest.fn() };
  });
  mockGetTicket.mockResolvedValue(BASE_TICKET);
  mockGetEvent.mockResolvedValue(EVENT);
  mockTransferTicket.mockResolvedValue({ ...BASE_TICKET });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Detalhe do Ingresso e QR Code Dinâmico (RF-114 / RF-115)', () => {
  it('renderiza QR Code com o code do ingresso válido e relógio ao vivo', async () => {
    await render(<TicketDetailScreen />);

    const qr = await screen.findByTestId('ticket-qr-svg');
    expect(qr.props.accessibilityLabel).toBe('A1B2C3D4E5F6');
    expect(screen.getByText('Ingresso ativo ao vivo')).toBeTruthy();
    expect(screen.getByText(/Horário oficial:/)).toBeTruthy();
    expect(screen.getByText('A1B2 - C3D4 - E5F6')).toBeTruthy();
  });

  it('ingresso utilizado exibe usedAt e não renderiza QR Code', async () => {
    mockGetTicket.mockResolvedValue({
      ...BASE_TICKET,
      status: 'used',
      usedAt: '2026-12-10T23:00:00.000Z',
    });

    await render(<TicketDetailScreen />);

    expect(await screen.findByText('Ingresso já utilizado')).toBeTruthy();
    expect(screen.getByText(/Validação registrada em/)).toBeTruthy();
    expect(screen.queryByTestId('ticket-qr-svg')).toBeNull();
  });

  it('ingresso cancelado exibe aviso de cancelamento e não renderiza QR Code', async () => {
    mockGetTicket.mockResolvedValue({
      ...BASE_TICKET,
      status: 'cancelled',
    });

    await render(<TicketDetailScreen />);

    expect(await screen.findByText('Ingresso cancelado')).toBeTruthy();
    expect(screen.queryByTestId('ticket-qr-svg')).toBeNull();
  });

  it('trata 403 ou 404 exibindo aviso e botão para voltar à carteira', async () => {
    mockGetTicket.mockRejectedValueOnce(new ApiError(403, 'Acesso negado'));
    await render(<TicketDetailScreen />);

    expect(
      await screen.findByText('Ingresso não encontrado ou transferido para outra conta.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Voltar para Meus Ingressos'));
    expect(mockReplace).toHaveBeenCalledWith('/carteira');
  });

  it('revalida o ingresso ao voltar o app para o estado active', async () => {
    await render(<TicketDetailScreen />);
    await screen.findByTestId('ticket-qr-svg');
    expect(mockGetTicket).toHaveBeenCalledTimes(1);

    await act(async () => {
      appStateListener?.('active');
    });

    await waitFor(() => {
      expect(mockGetTicket).toHaveBeenCalledTimes(2);
    });
  });

  it('permite transferir o ingresso e redireciona para /carteira com aviso', async () => {
    await render(<TicketDetailScreen />);
    await fireEvent.press(await screen.findByText('Transferir Ingresso'));

    await fireEvent.changeText(
      screen.getByPlaceholderText('E-mail do destinatário'),
      'destino@email.com',
    );
    await fireEvent.press(screen.getByText('Confirmar transferência'));

    await waitFor(() => {
      expect(mockTransferTicket).toHaveBeenCalledWith('t1', 'destino@email.com');
      expect(mockReplace).toHaveBeenCalledWith({
        pathname: '/carteira',
        params: { transferido: '1' },
      });
    });
  });

  it('exibe aviso de evento encerrado e oculta QR Code e transferência quando passa do horário de término', async () => {
    mockGetEvent.mockResolvedValueOnce({
      ...EVENT,
      startsAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    });

    await render(<TicketDetailScreen />);

    expect(await screen.findByText('Evento encerrado')).toBeTruthy();
    expect(screen.getByText('Encerrado')).toBeTruthy();
    expect(screen.queryByTestId('ticket-qr-svg')).toBeNull();
    expect(screen.queryByText('Transferir Ingresso')).toBeNull();
  });
});
