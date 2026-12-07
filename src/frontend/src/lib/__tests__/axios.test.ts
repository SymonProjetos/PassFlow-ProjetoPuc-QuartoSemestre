import MockAdapter from 'axios-mock-adapter';
import { api, setUnauthorizedHandler, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

describe('Cliente axios do front (RF-101, RF-102, RF-103)', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(api);
    setUnauthorizedHandler(null);
  });

  afterEach(() => mock.restore());

  it('aponta para a base do API Gateway', () => {
    expect(api.defaults.baseURL).toBe('http://localhost:3000/api/v1');
  });

  it('envia o cookie de sessão junto das chamadas (withCredentials)', () => {
    expect(api.defaults.withCredentials).toBe(true);
  });

  it('não monta cabeçalho Authorization: o token não passa pelo JavaScript', async () => {
    mock.onGet(RoutesApi.USERS_ME).reply(200, {});

    await api.get(RoutesApi.USERS_ME);

    expect(mock.history.get[0].headers?.Authorization).toBeUndefined();
  });

  it('o módulo não expõe nenhuma forma de gravar o token (nada para um XSS roubar)', async () => {
    const modulo = await import('@/lib/axios');

    expect(Object.keys(modulo)).not.toContain('setAccessToken');
  });

  it('encerra a sessão no 401 de uma rota autenticada', async () => {
    const aoExpirar = jest.fn();
    setUnauthorizedHandler(aoExpirar);
    mock.onGet(RoutesApi.USERS_ME).reply(401, { message: 'Sessão encerrada' });

    await expect(api.get(RoutesApi.USERS_ME)).rejects.toBeDefined();

    expect(aoExpirar).toHaveBeenCalledTimes(1);
  });

  it('não encerra a sessão no 401 de login (credencial inválida)', async () => {
    const aoExpirar = jest.fn();
    setUnauthorizedHandler(aoExpirar);
    mock.onPost(RoutesApi.AUTH_LOGIN).reply(401, { message: 'E-mail ou senha inválidos' });

    await expect(
      api.post(RoutesApi.AUTH_LOGIN, {}, { headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' } }),
    ).rejects.toBeDefined();

    expect(aoExpirar).not.toHaveBeenCalled();
  });
});
