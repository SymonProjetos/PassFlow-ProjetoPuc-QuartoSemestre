import { Logger } from '@nestjs/common';
import { SessionCheck } from './session-check';

describe('SessionCheck (revogação de sessões no gateway)', () => {
  const fetchMock = jest.fn();
  const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;
  let sessions: SessionCheck;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-10-07T12:00:00Z') });
    fetchMock.mockReset();
    global.fetch = fetchMock;
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    sessions = new SessionCheck('http://identity:3001');
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('pergunta ao identity repassando o token', async () => {
    fetchMock.mockResolvedValue({ status: 204, ok: true });

    await expect(sessions.isActive('tok', inOneHour())).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://identity:3001/api/v1/users/me/session');
    expect(init.headers).toEqual({ authorization: 'Bearer tok' });
  });

  it('sessão ativa fica 30 s em cache e depois é conferida de novo', async () => {
    fetchMock.mockResolvedValue({ status: 204, ok: true });

    await sessions.isActive('tok', inOneHour());
    jest.advanceTimersByTime(29_000);
    await sessions.isActive('tok', inOneHour());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // a senha foi trocada nesse meio-tempo: na próxima conferência o token cai
    fetchMock.mockResolvedValue({ status: 401, ok: false });
    jest.advanceTimersByTime(2_000);
    await expect(sessions.isActive('tok', inOneHour())).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('sessão encerrada (401) ou conta inexistente (404) fica bloqueada até o token expirar', async () => {
    fetchMock.mockResolvedValueOnce({ status: 401, ok: false });
    fetchMock.mockResolvedValueOnce({ status: 404, ok: false });

    await expect(sessions.isActive('revogado', inOneHour())).resolves.toBe(false);
    await expect(sessions.isActive('excluido', inOneHour())).resolves.toBe(false);
    jest.advanceTimersByTime(30 * 60 * 1000);
    await expect(sessions.isActive('revogado', inOneHour())).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('identity fora do ar: libera (a assinatura já foi validada) e tenta de novo em 5 s', async () => {
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));

    await expect(sessions.isActive('tok', inOneHour())).resolves.toBe(true);
    await sessions.isActive('tok', inOneHour());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(5_000);
    await sessions.isActive('tok', inOneHour());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('erro 5xx do identity também libera', async () => {
    fetchMock.mockResolvedValue({ status: 503, ok: false });
    await expect(sessions.isActive('tok', inOneHour())).resolves.toBe(true);
  });

  it('forget e remember=false: confere de novo e não guarda o resultado', async () => {
    fetchMock.mockResolvedValue({ status: 204, ok: true });
    await sessions.isActive('tok', inOneHour());

    // DELETE /users/me: descarta o cache e confere sem guardar
    sessions.forget('tok');
    await sessions.isActive('tok', inOneHour(), false);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // conta excluída: a próxima requisição confere de novo e já recebe 401
    fetchMock.mockResolvedValue({ status: 401, ok: false });
    await expect(sessions.isActive('tok', inOneHour())).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('limita o tamanho do cache', async () => {
    sessions = new SessionCheck('http://identity:3001', { maxEntries: 2 });
    fetchMock.mockResolvedValue({ status: 204, ok: true });

    await sessions.isActive('a', inOneHour());
    await sessions.isActive('b', inOneHour());
    await sessions.isActive('c', inOneHour()); // descarta "a", a mais antiga
    await sessions.isActive('c', inOneHour());
    await sessions.isActive('a', inOneHour());

    expect(fetchMock.mock.calls.map(([, init]) => init.headers.authorization)).toEqual([
      'Bearer a',
      'Bearer b',
      'Bearer c',
      'Bearer a',
    ]);
  });
});
