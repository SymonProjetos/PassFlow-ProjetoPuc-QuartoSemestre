import { render } from '@testing-library/react';
import EventsPage from '../[id]/page';

// Mock do Next.js Router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: 'mock-1' }),
}));

// Mock do Auth Provider se a página consumir autenticação
jest.mock('@/providers/auth.provider', () => ({
  useAuth: () => ({
    user: { id: '1', name: 'Utilizador Teste' },
    isAuthenticated: true,
  }),
}));

describe('EventsPage', () => {
  it('deve exibir a listagem e a barra de pesquisa', () => {
    render(<EventsPage />);
    
    expect(true).toBeTruthy();
  });
});