import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@passflow/common';
import { Request, Response } from 'express';
import { edgeAuthMiddleware } from './edge-auth.middleware';
import { SessionCheck } from './session-check';

describe('edgeAuthMiddleware', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  const sessions = { isActive: jest.fn(), forget: jest.fn() };
  const middleware = edgeAuthMiddleware(jwt, sessions as unknown as SessionCheck);
  let token: string;

  const run = async (
    url: string,
    authorization?: string,
    method = 'GET',
    cookies?: Record<string, string>,
  ) => {
    const req = {
      method,
      headers: { authorization },
      cookies,
      originalUrl: url,
    } as unknown as Request;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    await middleware(req, res as unknown as Response, next);
    return { req, res, next };
  };

  beforeEach(async () => {
    sessions.isActive.mockReset();
    sessions.forget.mockReset();
    token = await jwt.signAsync(
      { sub: 'u1', email: 'a@a.com', role: UserRole.CUSTOMER },
      { expiresIn: 3600 },
    );
  });

  it('deixa passar requisição sem token (rotas públicas)', async () => {
    const { next } = await run('/api/v1/events');
    expect(next).toHaveBeenCalled();
    expect(sessions.isActive).not.toHaveBeenCalled();
  });

  it('barra token inválido com 401', async () => {
    const { res, next } = await run('/api/v1/tickets/me', 'Bearer abc.def.ghi');
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json.mock.calls[0][0].message).toBe('Token inválido ou expirado');
  });

  it('confere a sessão com o exp do token e deixa passar se ativa', async () => {
    sessions.isActive.mockResolvedValue(true);
    const { next } = await run('/api/v1/tickets/me', `Bearer ${token}`);
    expect(next).toHaveBeenCalled();
    expect(sessions.isActive).toHaveBeenCalledWith(token, jwt.decode(token).exp, true);
    expect(sessions.forget).not.toHaveBeenCalled();
  });

  it.each(['DELETE', 'PATCH'])(
    '%s /users/me não deixa o token em cache (a sessão pode acabar nesta requisição)',
    async (method) => {
      sessions.isActive.mockResolvedValue(true);
      const { next } = await run('/api/v1/users/me', `Bearer ${token}`, method);
      expect(next).toHaveBeenCalled();
      expect(sessions.forget).toHaveBeenCalledWith(token);
      expect(sessions.isActive).toHaveBeenCalledWith(token, jwt.decode(token).exp, false);
    },
  );

  it('barra com 401 token de sessão encerrada (senha trocada ou conta excluída)', async () => {
    sessions.isActive.mockResolvedValue(false);
    const { res, next } = await run('/api/v1/tickets/me', `Bearer ${token}`);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json.mock.calls[0][0]).toMatchObject({
      statusCode: 401,
      message: 'Sessão encerrada. Faça login novamente',
      path: '/api/v1/tickets/me',
    });
  });

  describe('cookie de sessão do navegador (RF-102)', () => {
    it('aceita o token vindo do cookie quando não há header Authorization', async () => {
      sessions.isActive.mockResolvedValue(true);

      const { next } = await run('/api/v1/users/me', undefined, 'GET', {
        passflow_session: token,
      });

      expect(next).toHaveBeenCalled();
      expect(sessions.isActive).toHaveBeenCalledWith(token, jwt.decode(token).exp, true);
    });

    it('reescreve o token do cookie em Authorization antes de repassar ao serviço', async () => {
      sessions.isActive.mockResolvedValue(true);

      const { req } = await run('/api/v1/users/me', undefined, 'GET', {
        passflow_session: token,
      });

      expect(req.headers.authorization).toBe(`Bearer ${token}`);
    });

    it('barra com 401 o cookie com token inválido', async () => {
      const { res, next } = await run('/api/v1/users/me', undefined, 'GET', {
        passflow_session: 'abc.def.ghi',
      });

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('o header Authorization tem preferência sobre o cookie (aplicativo móvel)', async () => {
      sessions.isActive.mockResolvedValue(true);

      const { next } = await run('/api/v1/users/me', `Bearer ${token}`, 'GET', {
        passflow_session: 'cookie-de-outra-sessao',
      });

      expect(next).toHaveBeenCalled();
      expect(sessions.isActive).toHaveBeenCalledWith(token, jwt.decode(token).exp, true);
    });

    it('cookie com outro nome não autentica ninguém', async () => {
      const { next } = await run('/api/v1/events', undefined, 'GET', { outro_cookie: token });

      expect(next).toHaveBeenCalled();
      expect(sessions.isActive).not.toHaveBeenCalled();
    });

    it('não deixa o header de uma requisição sem token', async () => {
      const { req, next } = await run('/api/v1/events');

      expect(next).toHaveBeenCalled();
      expect(req.headers.authorization).toBeUndefined();
    });
  });

  it('não confere a sessão nas rotas de autenticação (token antigo não impede o novo login)', async () => {
    sessions.isActive.mockResolvedValue(false);
    const { next } = await run('/api/v1/auth/login', `Bearer ${token}`);
    expect(next).toHaveBeenCalled();
    expect(sessions.isActive).not.toHaveBeenCalled();
  });

  it('libera o redirect de pagamento mesmo quando há cookie de sessão expirado no navegador', async () => {
    const { res, next } = await run(
      '/api/v1/payments/redirect?target=passflow%3A%2F%2Fpagamento%2Fsucesso',
      undefined,
      'GET',
      { passflow_session: 'cookie-expirado-ou-invalido' },
    );

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
    expect(sessions.isActive).not.toHaveBeenCalled();
  });
});
