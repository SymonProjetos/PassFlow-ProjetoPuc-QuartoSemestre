import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock, setSearchParams } from '@/test-utils/router-mock';
import { loginApi } from '@/api/auth/login.api';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { AuthProvider } from '@/providers/auth.provider';
import { LocalStorageKeys } from '@/utils/enums/local-storage-keys.enum';
import { UserRole } from '@/utils/enums/user-role.enum';
import { LoginForm } from '../LoginForm';

jest.mock('@/api/auth/login.api');
// O AuthProvider pergunta ao backend, ao montar, se o cookie de sessão vale.
jest.mock('@/api/auth/check-session.api');

const loginApiMock = loginApi as jest.MockedFunction<typeof loginApi>;
const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;

const respostaDeLogin = {
  accessToken: 'jwt-de-teste',
  tokenType: 'Bearer' as const,
  expiresIn: 3600,
  user: { id: 'u1', name: 'Mariana Lopes', email: 'mariana@email.com', role: UserRole.CUSTOMER },
};

/** Monta a tela e espera o AuthProvider terminar de conferir a sessão. */
async function renderLogin() {
  const utils = render(
    <AuthProvider>
      <LoginForm />
    </AuthProvider>,
  );
  await waitFor(() => expect(checkSessionApiMock).toHaveBeenCalled());
  return utils;
}

describe('Tela de login (RF-102)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    setSearchParams('');
    // sem sessão aberta
    checkSessionApiMock.mockResolvedValue(null);
  });

  it('exige e-mail válido e senha antes de chamar a API', async () => {
    const user = userEvent.setup();
    await renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'nao-e-email');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument();
    expect(await screen.findByText('Informe a senha')).toBeInTheDocument();
    expect(loginApiMock).not.toHaveBeenCalled();
  });

  it('autentica e leva para a página inicial de eventos', async () => {
    const user = userEvent.setup();
    loginApiMock.mockResolvedValue(respostaDeLogin);
    await renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaForte123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() =>
      expect(loginApiMock).toHaveBeenCalledWith({
        email: 'mariana@email.com',
        password: 'senhaForte123',
      }),
    );
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/'));
  });

  it('não guarda o token no navegador: a sessão vem no cookie HttpOnly', async () => {
    const user = userEvent.setup();
    loginApiMock.mockResolvedValue(respostaDeLogin);
    await renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaForte123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/'));

    // nada em localStorage/sessionStorage e nada legível em document.cookie
    const guardado = JSON.stringify({ ...window.localStorage, ...window.sessionStorage });
    expect(guardado).not.toContain('jwt-de-teste');
    expect(document.cookie).not.toContain('jwt-de-teste');
  });

  it('só lembra o e-mail quando "Lembrar de mim" fica marcado', async () => {
    const user = userEvent.setup();
    loginApiMock.mockResolvedValue(respostaDeLogin);
    await renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaForte123');
    await user.click(screen.getByLabelText('Lembrar de mim'));
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() =>
      expect(window.localStorage.getItem(LocalStorageKeys.REMEMBERED_EMAIL)).toBe(
        'mariana@email.com',
      ),
    );
  });

  it('mostra a mensagem do backend quando a credencial está errada', async () => {
    const user = userEvent.setup();
    loginApiMock.mockRejectedValue(new Error('E-mail ou senha inválidos'));
    await renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaErrada');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos');
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('avisa quando o usuário chega aqui por sessão encerrada', async () => {
    setSearchParams('sessao=expirada');
    await renderLogin();

    expect(await screen.findByRole('alert')).toHaveTextContent('Sua sessão foi encerrada');
  });

  it('a senha fica oculta até o usuário pedir para ver', async () => {
    const user = userEvent.setup();
    await renderLogin();

    const senha = screen.getByLabelText('Senha');
    expect(senha).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(senha).toHaveAttribute('type', 'text');
  });
});
