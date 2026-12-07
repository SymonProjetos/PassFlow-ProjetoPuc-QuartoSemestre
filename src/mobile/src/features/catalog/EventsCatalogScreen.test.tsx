import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/services/api';
import type { EventSummary } from '@/services/events';

const mockPush = jest.fn();
const mockSearchEvents = jest.fn();
let mockUser: { id: string; name: string; email: string; role: string } | null = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: 'customer',
};

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
  },
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser }),
}));
jest.mock('@/services/events', () => {
  const actual = jest.requireActual('@/services/events');
  return {
    ...actual,
    searchEvents: (...args: unknown[]) => mockSearchEvents(...args),
  };
});
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import EventsCatalogScreen from './EventsCatalogScreen';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
const pastIso = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

const EVENTS: EventSummary[] = [
  {
    id: 'evt-1',
    title: 'Festival de Verão 2027',
    category: 'Festivais',
    kind: 'sectored',
    startsAt: futureIso(30),
    venue: { name: 'Parque Olímpico', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [
      { id: 's1', name: 'Pista', capacity: 100, priceCents: 15000 },
      { id: 's2', name: 'Camarote', capacity: 50, priceCents: 45000 },
    ],
  },
  {
    id: 'evt-2',
    title: 'O Auto da Compadecida',
    category: 'Teatros',
    kind: 'seated',
    startsAt: futureIso(20),
    venue: { name: 'Teatro Bradesco Rio', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [{ id: 's3', name: 'Plateia', capacity: 80, priceCents: 8000 }],
  },
  {
    id: 'evt-3',
    title: 'Feira Gastronômica Artesanal',
    category: 'Festivais',
    kind: 'sectored',
    startsAt: futureIso(10),
    venue: { name: 'Praça da Liberdade', city: 'Belo Horizonte', state: 'MG' },
    sectors: [{ id: 's4', name: 'Entrada', capacity: 500, priceCents: 0 }],
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = {
    id: 'u1',
    name: 'Mariana Lopes',
    email: 'mariana@email.com',
    role: 'customer',
  };
  mockSearchEvents.mockResolvedValue({
    items: EVENTS,
    total: EVENTS.length,
    page: 1,
    limit: 20,
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Catálogo e Busca de Eventos (RF-107)', () => {
  it('carrega a vitrine inicial com destaques, outros eventos e preço mínimo', async () => {
    await render(<EventsCatalogScreen />);

    expect(await screen.findByText('Em Destaque')).toBeTruthy();
    expect(screen.getByText('Festival de Verão 2027')).toBeTruthy();
    expect(screen.getByText('Outros Eventos')).toBeTruthy();
    expect(screen.getByText('Feira Gastronômica Artesanal')).toBeTruthy();
    expect(screen.getByText('Gratuito')).toBeTruthy();
    expect(screen.getByText(/R\$\s*150,00/)).toBeTruthy();
    expect(mockSearchEvents).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 20,
        from: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      }),
      expect.any(AbortSignal),
    );
  });

  it('oculta eventos com datas que já passaram mesmo para usuário comum logado', async () => {
    const pastEvent: EventSummary = {
      id: 'evt-past',
      title: 'Show que Já Passou',
      category: 'Shows',
      kind: 'sectored',
      startsAt: pastIso(2),
      venue: { name: 'Arena Antiga', city: 'Curitiba', state: 'PR' },
      sectors: [{ id: 's-old', name: 'Pista', capacity: 100, priceCents: 9000 }],
    };
    const expiredTodayEvent: EventSummary = {
      id: 'evt-ended',
      title: 'Evento Encerrado Hoje',
      category: 'Shows',
      kind: 'sectored',
      startsAt: pastIso(0),
      endsAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      venue: { name: 'Arena Hoje', city: 'Curitiba', state: 'PR' },
      sectors: [{ id: 's-end', name: 'Pista', capacity: 100, priceCents: 9000 }],
    };

    mockSearchEvents.mockResolvedValueOnce({
      items: [pastEvent, expiredTodayEvent, ...EVENTS],
      total: EVENTS.length + 2,
      page: 1,
      limit: 20,
    });

    await render(<EventsCatalogScreen />);

    expect(await screen.findByText('Festival de Verão 2027')).toBeTruthy();
    expect(screen.queryByText('Show que Já Passou')).toBeNull();
    expect(screen.queryByText('Evento Encerrado Hoje')).toBeNull();
  });

  it('aplica debounce de 350ms ao digitar na barra de busca', async () => {
    await render(<EventsCatalogScreen />);
    await screen.findByText('Festival de Verão 2027');
    mockSearchEvents.mockClear();

    jest.useFakeTimers();
    const input = screen.getByPlaceholderText('Buscar eventos, shows ou artistas...');
    await fireEvent.changeText(input, 'Auto');

    expect(mockSearchEvents).not.toHaveBeenCalled();

    await act(() => {
      jest.advanceTimersByTime(350);
    });
    jest.useRealTimers();

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'Auto', page: 1 }),
        expect.any(AbortSignal),
      );
    });
  });

  it('envia categoria selecionada na busca', async () => {
    await render(<EventsCatalogScreen />);
    await screen.findByText('Festival de Verão 2027');
    mockSearchEvents.mockClear();

    await fireEvent.press(screen.getByText('Shows'));
    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'show', page: 1 }),
        expect.any(AbortSignal),
      );
    });
  });

  it('exibe estado vazio com botão de limpar filtros e trata erro de rede com tentar novamente', async () => {
    mockSearchEvents.mockResolvedValueOnce({ items: [], total: 0, page: 1, limit: 20 });
    await render(<EventsCatalogScreen />);

    expect(await screen.findByText('Nenhum evento encontrado')).toBeTruthy();

    mockSearchEvents.mockRejectedValueOnce(new ApiError(0, 'Sem conexão com o servidor'));
    await fireEvent.press(screen.getByText('Shows'));

    expect(
      await screen.findByText('Sem conexão com o servidor. Confira a internet e o EXPO_PUBLIC_API_URL.'),
    ).toBeTruthy();
    expect(screen.getByText('Tentar novamente')).toBeTruthy();
  });

  it('navega para /eventos/[id] ao tocar em um card', async () => {
    await render(<EventsCatalogScreen />);
    const cardTitle = await screen.findByText('Feira Gastronômica Artesanal');
    await fireEvent.press(cardTitle);

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/eventos/[id]',
      params: { id: 'evt-3' },
    });
  });
});