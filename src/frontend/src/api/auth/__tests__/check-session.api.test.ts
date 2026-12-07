import MockAdapter from 'axios-mock-adapter';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { api, setUnauthorizedHandler, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import { UserRole } from '@/utils/enums/user-role.enum';

const perfil = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: UserRole.CUSTOMER,
  document: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T14:32:00.000Z',
};

describe('checkSessionApi — conferência da sessão na abertura (RF-102)', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(api);
    setUnauthorizedHandler(null);
  });

  afterEach(() => mock.restore());

  it('devolve o perfil quando o cookie de sessão vale', async () => {
    mock.onGet(RoutesApi.USERS_ME).reply(200, perfil);

    await expect(checkSessionApi()).resolves.toEqual(perfil);
  });

  it('devolve null no 401, em vez de lançar: visitante anônimo é caso normal', async () => {
    mock.onGet(RoutesApi.USERS_ME).reply(401, { message: 'Sessão encerrada' });

    await expect(checkSessionApi()).resolves.toBeNull();
  });

  it('devolve null se o backend estiver fora', async () => {
    mock.onGet(RoutesApi.USERS_ME).networkError();

    await expect(checkSessionApi()).resolves.toBeNull();
  });

  it('pede para pular o tratamento global de 401', async () => {
    mock.onGet(RoutesApi.USERS_ME).reply(200, perfil);

    await checkSessionApi();

    expect(mock.history.get[0].headers?.[SKIP_AUTH_REDIRECT_HEADER]).toBe('true');
  });

  /**
   * Regressão: sem o cabeçalho acima, o 401 da abertura caía no tratamento
   * global e todo visitante anônimo era mandado para /login?sessao=expirada,
   * vendo "Sua sessão foi encerrada" sem nunca ter entrado.
   */
  it('não trata o visitante anônimo como sessão expirada', async () => {
    const aoExpirar = jest.fn();
    setUnauthorizedHandler(aoExpirar);
    mock.onGet(RoutesApi.USERS_ME).reply(401, { message: 'Sessão encerrada' });

    await checkSessionApi();

    expect(aoExpirar).not.toHaveBeenCalled();
  });
});
