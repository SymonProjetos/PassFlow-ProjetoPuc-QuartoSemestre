import { render, screen } from '@testing-library/react';
import { PaymentCancelClient } from '../PaymentCancelClient';

// Mock de navegação
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams({ canceled: 'true' }),
}));

// Mock da autenticação
jest.mock('@/providers/auth.provider', () => ({
  useAuth: () => ({
    user: { id: 'usr-1', name: 'Luisa Helena' },
    isAuthenticated: true,
  }),
}));

// Mock do RequireAuth
jest.mock('@/components/RequireAuth', () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe('Payment Cancel Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Renderiza o aviso de pagamento cancelado', () => {
    render(<PaymentCancelClient />);

    expect(screen.getByText(/Pagamento Cancelado/i)).toBeInTheDocument();
  });

  test('Exibe opção para tentar novamente ou ver outros eventos', () => {
    render(<PaymentCancelClient />);

    const tryAgainBtn = screen.getByRole('link', { name: /Tentar Novamente/i });
    const otherEventsBtn = screen.getByRole('link', { name: /Ver Outros Eventos/i });

    expect(tryAgainBtn).toBeInTheDocument();
    expect(otherEventsBtn).toBeInTheDocument();
  });
});