import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockSignUp = jest.fn();
const mockReplace = jest.fn();

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, signUp: mockSignUp }),
}));
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  Redirect: () => null,
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import RegisterScreen from '../cadastro';

/** Preenche os campos pelo placeholder; ignora os que não existem na aba atual. */
async function fill(overrides: Record<string, string> = {}) {
  const data: Record<string, string> = {
    'Digite o seu nome completo': 'Mariana Lopes',
    'nome@email.com': 'mariana@email.com',
    'Crie uma senha segura': 'senhaForte123',
    'Repita a sua senha': 'senhaForte123',
    ...overrides,
  };
  for (const [placeholder, value] of Object.entries(data)) {
    const field = screen.queryByPlaceholderText(placeholder);
    if (field) await fireEvent.changeText(field, value);
  }
}

beforeEach(() => {
  mockSignUp.mockReset();
  mockReplace.mockReset();
});

describe('Tela de Cadastro (RF-101)', () => {
  it('renderiza com o perfil "Quero Comprar" por padrão (campo CPF)', async () => {
    await render(<RegisterScreen />);
    expect(screen.getByText('CPF')).toBeTruthy();
    expect(screen.getByText('Criar Conta')).toBeTruthy();
  });

  it('valida campos obrigatórios antes de chamar a API', async () => {
    await render(<RegisterScreen />);
    await fireEvent.press(screen.getByText('Criar Conta'));
    expect(screen.getByText('Informe um e-mail válido')).toBeTruthy();
    expect(screen.getByText('É preciso aceitar os termos para continuar')).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('acusa senhas que não conferem', async () => {
    await render(<RegisterScreen />);
    await fill({ 'Repita a sua senha': 'outraSenha' });
    await fireEvent.press(screen.getByText('Criar Conta'));
    expect(screen.getByText('As senhas não conferem')).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('exige CPF/CNPJ ao escolher "Quero Criar Eventos"', async () => {
    await render(<RegisterScreen />);
    await fireEvent.press(screen.getByText('Quero Criar Eventos'));
    expect(screen.getByText('CPF ou CNPJ')).toBeTruthy();
    await fill();
    await fireEvent.press(screen.getByRole('checkbox'));
    await fireEvent.press(screen.getByText('Criar Conta'));
    expect(screen.getByText('Informe o CPF ou CNPJ')).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('cadastra um comprador válido sem documento', async () => {
    mockSignUp.mockResolvedValueOnce(undefined);
    await render(<RegisterScreen />);
    await fill();
    await fireEvent.press(screen.getByRole('checkbox'));
    await fireEvent.press(screen.getByText('Criar Conta'));
    await waitFor(() =>
      expect(mockSignUp).toHaveBeenCalledWith({
        name: 'Mariana Lopes',
        email: 'mariana@email.com',
        password: 'senhaForte123',
        role: 'customer',
      }),
    );
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });
});