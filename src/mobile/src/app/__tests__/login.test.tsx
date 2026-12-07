import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/services/api';

const mockSignIn = jest.fn();
const mockReplace = jest.fn();

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, signIn: mockSignIn }),
}));
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  Redirect: () => null,
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import LoginScreen from '../login';

beforeEach(() => {
  mockSignIn.mockReset();
  mockReplace.mockReset();
});

describe('Tela de Login (RF-102)', () => {
  it('renderiza o formulário de acesso', async () => {
    await render(<LoginScreen />);
    expect(screen.getByText('Acesse sua conta')).toBeTruthy();
    expect(screen.getByPlaceholderText('Digite o seu e-mail')).toBeTruthy();
    expect(screen.getByPlaceholderText('Digite a sua senha')).toBeTruthy();
  });

  it('não autentica com e-mail inválido', async () => {
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('Digite o seu e-mail'), 'nao-e-email');
    await fireEvent.changeText(screen.getByPlaceholderText('Digite a sua senha'), 'senha123');
    await fireEvent.press(screen.getByText('Entrar'));
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('autentica com credenciais válidas e redireciona', async () => {
    mockSignIn.mockResolvedValueOnce(undefined);
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('Digite o seu e-mail'), 'mariana@email.com');
    await fireEvent.changeText(screen.getByPlaceholderText('Digite a sua senha'), 'senhaForte123');
    await fireEvent.press(screen.getByText('Entrar'));
    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('mariana@email.com', 'senhaForte123'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });

  it('mostra a mensagem do backend quando o login falha', async () => {
    mockSignIn.mockRejectedValueOnce(new ApiError(401, 'E-mail ou senha inválidos'));
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('Digite o seu e-mail'), 'mariana@email.com');
    await fireEvent.changeText(screen.getByPlaceholderText('Digite a sua senha'), 'senhaErrada');
    await fireEvent.press(screen.getByText('Entrar'));
    expect(await screen.findByText('E-mail ou senha inválidos')).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
