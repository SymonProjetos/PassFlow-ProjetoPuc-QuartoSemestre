import { fireEvent, render, screen } from '@testing-library/react';
import EventDetailPage from '../[id]/page';

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'event-1' }),
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/providers/auth.provider', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));

describe('mapa de lugares marcados', () => {
  const originalFetch = global.fetch;
  afterEach(() => { global.fetch = originalFetch; });

  it('identifica assentos acessíveis e exibe todos os lugares de uma fileira extensa', async () => {
    global.fetch = jest.fn().mockImplementation(async (input) => {
      const url = String(input);
      const data = url.includes('/inventory/')
        ? { sectors: [{ sectorId: 'sector-1' }], takenSeats: [{ sectorId: 'sector-1', seatCode: 'E2' }] }
        : {
            id: 'event-1', title: 'Teatro', kind: 'seated', startsAt: '2027-01-01T20:00:00Z',
            venue: { name: 'Teatro', city: 'São Paulo' },
            sectors: [{ id: 'sector-1', name: 'Plateia', priceCents: 1000,
              seats: Array.from({ length: 100 }, (_, i) => ({ code: `E${i + 1}`, row: 'E', number: i + 1, accessible: i < 2, available: i !== 2 })) }],
          };
      return { ok: true, json: async () => data } as Response;
    });

    render(<EventDetailPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Escolher no Mapa/i }));
    expect(await screen.findByRole('button', { name: 'Assento E1, acessível para PcD' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Assento E2, acessível para PcD, indisponível' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Assento E3, indisponível' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Assento E2, acessível para PcD, indisponível' })).toHaveClass('seatDisabled');
    expect(screen.getByRole('button', { name: 'Assento E3, indisponível' })).toHaveClass('seatDisabled');
    expect(screen.getByText('Indisponível')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Assento E100' })).toBeInTheDocument();
    expect(screen.getByText('E')).toBeInTheDocument();
    expect(screen.getByText('Acessível (PcD)')).toBeInTheDocument();
  });
});
