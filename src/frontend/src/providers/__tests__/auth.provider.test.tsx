import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock } from '@/test-utils/router-mock';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { AuthProvider, useAuth } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import type { UserProfile } from '@/utils/types/auth.type';

jest.mock('@/api/auth/check-session.api');
jest.mock('@/api/auth/logout.api');

const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;
const logoutApiMock = logoutApi as jest.MockedFunction<typeof logoutApi>;

const perfil: UserProfile = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: UserRole.CUSTOMER,
  document: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T14:32:00.000Z',
};

/** Expõe o estado do provider para o teste. */
function Sonda() {
  const { user, ready, signOut } = useAuth();
  return (
    <div>
      <span data-testid="ready">{String(ready)}</span>
      <span data-testid="user">{user ? user.name : 'anônimo'}</span>
      <button type="button" onClick={() => signOut()}>
        Sair
      </button>
    </div>
  );
}

function renderProvider() {
  return render(
    <AuthProvider>
      <Sonda />
    </AuthProvider>,
  );
}

describe('AuthProvider — sessão em cookie HttpOnly (RF-102)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    logoutApiMock.mockResolvedValue();
  });

  it('pergunta ao backend se o cookie de sessão vale, em vez de ler um token local', async () => {
    checkSessionApiMock.mockResolvedValue(perfil);

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('ready')).toHaveTextContent('true'));
    expect(checkSessionApiMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('user')).toHaveTextContent('Mariana Lopes');
  });

  it('trata 401 na abertura como visitante anônimo', async () => {
    checkSessionApiMock.mockResolvedValue(null);

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('ready')).toHaveTextContent('true'));
    expect(screen.getByTestId('user')).toHaveTextContent('anônimo');
  });

  it('não grava nada do usuário no armazenamento do navegador', async () => {
    checkSessionApiMock.mockResolvedValue(perfil);

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Mariana Lopes'));
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('sair pede ao backend para apagar o cookie e volta ao login', async () => {
    const user = userEvent.setup();
    checkSessionApiMock.mockResolvedValue(perfil);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Mariana Lopes'));

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    expect(logoutApiMock).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('anônimo'));
    expect(routerMock.replace).toHaveBeenCalledWith('/login');
  });

  it('sair limpa a tela mesmo se a chamada de logout falhar', async () => {
    const user = userEvent.setup();
    checkSessionApiMock.mockResolvedValue(perfil);
    logoutApiMock.mockRejectedValue(new Error('backend fora'));
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Mariana Lopes'));

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('anônimo'));
    expect(routerMock.replace).toHaveBeenCalledWith('/login');
  });
});
