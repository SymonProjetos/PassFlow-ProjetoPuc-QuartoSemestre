import '@/test-utils/router-mock';
import { render, screen, waitFor } from '@testing-library/react';
import Home from '../page';

const mockUseAuth = jest.fn();
jest.mock('@/providers/auth.provider', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseLocation = jest.fn();
jest.mock('@/providers/location.provider', () => ({
  useLocation: () => mockUseLocation(),
}));

const futureDateOnly = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const pastDateOnly = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Lista com 5 eventos futuros para garantir que a seção "Outros Eventos" seja renderizada
const mockEventsData = [
  {
    id: 'evt-1',
    title: 'Festival de Verão 2027',
    category: 'Festivais',
    startsAt: futureDateOnly(45),
    venue: { name: 'Praia de Copacabana', city: 'Rio de Janeiro', state: 'RJ' },
    sectors: [{ name: 'Pista', priceCents: 15000, capacity: 100, soldCount: 85, availableQuantity: 15 }],
    totalCapacity: 100,
    availableQuantity: 15, // <= 30 ingressos -> Badge "Esgotando"
    soldCount: 85,
    isFeatured: true,
  },
  {
    id: 'evt-2',
    title: 'Rock in BH - Edição Especial',
    category: 'Shows',
    startsAt: futureDateOnly(10),
    venue: { name: 'Mineirão', city: 'Belo Horizonte', state: 'MG' },
    sectors: [{ name: 'Pista', priceCents: 25000, capacity: 1000, soldCount: 500 }],
    soldCount: 500,
    isFeatured: true,
  },
  {
    id: 'evt-3',
    title: 'Teatro Musical SP',
    category: 'Teatros',
    startsAt: futureDateOnly(15),
    venue: { name: 'Teatro Bradesco', city: 'São Paulo', state: 'SP' },
    sectors: [{ name: 'Plateia', priceCents: 18000, capacity: 400, soldCount: 200 }],
    soldCount: 200,
    isFeatured: true,
  },
  {
    id: 'evt-4',
    title: 'Cinema ao Ar Livre',
    category: 'Cinemas',
    startsAt: futureDateOnly(20),
    venue: { name: 'Parque Ibirapuera', city: 'São Paulo', state: 'SP' },
    sectors: [{ name: 'Geral', priceCents: 5000, capacity: 300, soldCount: 150 }],
    soldCount: 150,
    isFeatured: true,
  },
  {
    id: 'evt-5',
    title: 'Show de Jazz no Sul',
    category: 'Shows',
    startsAt: futureDateOnly(60),
    venue: { name: 'Opinião', city: 'Porto Alegre', state: 'RS' },
    sectors: [{ name: 'Pista', priceCents: 8000, capacity: 200, soldCount: 10 }],
    soldCount: 10,
    isFeatured: false,
  },
];

describe('Home Page Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseLocation.mockReturnValue({
      selectedState: 'Todos os Estados',
      setSelectedState: jest.fn(),
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockEventsData,
    } as Response);
  });

  test('Renderiza eventos e exibe o badge "Esgotando" para eventos com baixo estoque', async () => {
    mockUseAuth.mockReturnValue({ user: null });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Festival de Verão 2027')).toBeInTheDocument();
    });

    expect(screen.getByText('Esgotando')).toBeInTheDocument();
  });

  test('Separa corretamente as seções "Em Destaque" e "Outros Eventos"', async () => {
    mockUseAuth.mockReturnValue({ user: null });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Em Destaque')).toBeInTheDocument();
      expect(screen.getByText('Outros Eventos')).toBeInTheDocument();
    });
  });

  test('Exibe o banner inferior para organizadores quando o usuário NÃO está logado', async () => {
    mockUseAuth.mockReturnValue({ user: null });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText(/Gerencie ingressos e lugares com eficiência/i)).toBeInTheDocument();
      expect(screen.getByText('Para Organizadores')).toBeInTheDocument();
    });
  });

  test('OCULTA o banner de organizadores quando o usuário está logado', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'usr-1', name: 'Luisa Helena', email: 'luisa@email.com' },
    });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Festival de Verão 2027')).toBeInTheDocument();
    });

    expect(screen.queryByText(/Gerencie ingressos e lugares com eficiência/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Para Organizadores')).not.toBeInTheDocument();
  });

  test('Envia filtro from na API e oculta eventos com datas passadas para usuário comum logado', async () => {
    mockUseAuth.mockReturnValue({
      ready: true,
      user: { id: 'usr-1', name: 'Luisa Helena', email: 'luisa@email.com', role: 'customer' },
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 'evt-past',
          title: 'Show que Já Aconteceu',
          category: 'Shows',
          startsAt: pastDateOnly(3),
          venue: { name: 'Arena Antiga', city: 'Curitiba', state: 'PR' },
          sectors: [{ name: 'Pista', priceCents: 10000, capacity: 100 }],
        },
        ...mockEventsData,
      ],
    } as Response);

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Festival de Verão 2027')).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/events\?from=/));
    expect(screen.queryByText('Show que Já Aconteceu')).not.toBeInTheDocument();
  });
});