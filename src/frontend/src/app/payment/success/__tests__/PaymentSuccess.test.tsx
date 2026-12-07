import { render, screen } from '@testing-library/react';
import PaymentSuccessContent from '../page';

// Mock das rotas e navegação do Next.js
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams({ orderId: 'ord-123', session_id: 'sess-abc' }),
}));

// Mock do provider de autenticação
jest.mock('@/providers/auth.provider', () => ({
  useAuth: () => ({
    user: { id: 'usr-1', name: 'Luisa Helena', email: 'luisa@email.com' },
    isAuthenticated: true,
  }),
}));

// Mock do wrapper RequireAuth
jest.mock('@/components/RequireAuth', () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe('Payment Success Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Renderiza a confirmação e mensagem de sucesso do pagamento', () => {
    render(<PaymentSuccessContent />);

    expect(screen.getByText(/Pagamento Confirmado/i)).toBeInTheDocument();
    expect(screen.getByText(/gateway de pagamento confirmou a transação/i)).toBeInTheDocument();
  });

  test('Exibe o botão de navegação para a carteira de ingressos', () => {
    render(<PaymentSuccessContent />);

    const linkIngressos = screen.getByRole('link', { name: /Acessar Minha Carteira de Ingressos/i });
    expect(linkIngressos).toBeInTheDocument();
  });
});