import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { AllExceptionsFilter } from '@passflow/common';
import {
  AUTH_THROTTLE,
  authThrottlerOptions,
  emailTracker,
  TOO_MANY_ATTEMPTS,
} from './auth-throttle';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * Limite de tentativas (RF-102) testado por HTTP: sobe o controller real numa
 * porta aleatória, com o AuthService simulado. Cada teste usa um app novo, então
 * os contadores começam zerados.
 */
describe('AuthController — limite de tentativas', () => {
  let app: INestApplication;
  let baseUrl: string;
  const authService = {
    register: jest.fn().mockResolvedValue({ accessToken: 'jwt-de-teste' }),
    login: jest.fn().mockResolvedValue({ accessToken: 'jwt-de-teste' }),
    forgotPassword: jest.fn().mockResolvedValue(undefined),
    resetPassword: jest.fn().mockResolvedValue(undefined),
  };
  /** Valores do .env lidos pelo controller ao montar o cookie de sessão. */
  const config = { get: (_key: string, padrao?: unknown) => padrao };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(authThrottlerOptions)],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0, '127.0.0.1');
    baseUrl = `${await app.getUrl()}`.replace('[::1]', '127.0.0.1');
  });

  afterEach(() => app.close());

  const post = (path: string, body: object) =>
    fetch(`${baseUrl}/auth/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  async function statuses(times: number, path: string, body: (i: number) => object) {
    const result: number[] = [];
    for (let i = 0; i < times; i++) result.push((await post(path, body(i))).status);
    return result;
  }

  it(`bloqueia o login na ${AUTH_THROTTLE.email.limit + 1}ª tentativa contra o mesmo e-mail`, async () => {
    const limit = AUTH_THROTTLE.email.limit;
    const result = await statuses(limit + 1, 'login', () => ({
      email: 'mariana@email.com',
      password: 'x',
    }));

    expect(result.slice(0, limit)).toEqual(Array(limit).fill(200));
    expect(result[limit]).toBe(429);
  });

  it('conta o e-mail sem diferenciar maiúsculas e espaços', async () => {
    const limit = AUTH_THROTTLE.email.limit;
    const variants = ['Mariana@Email.com', ' mariana@email.com ', 'MARIANA@EMAIL.COM'];
    const result = await statuses(limit + 1, 'login', (i) => ({
      email: variants[i % variants.length],
      password: 'x',
    }));
    expect(result[limit]).toBe(429);
  });

  it('responde 429 no formato padrão de erro, com Retry-After', async () => {
    await statuses(AUTH_THROTTLE.email.limit, 'login', () => ({ email: 'a@a.com', password: 'x' }));

    const res = await post('login', { email: 'a@a.com', password: 'x' });
    const body = await res.json();

    expect(res.status).toBe(429);
    expect(body).toMatchObject({ statusCode: 429, message: TOO_MANY_ATTEMPTS });
    expect(Number(res.headers.get('retry-after-email'))).toBeGreaterThan(0);
  });

  it('um e-mail bloqueado não bloqueia outro e-mail', async () => {
    await statuses(AUTH_THROTTLE.email.limit + 1, 'login', () => ({
      email: 'alvo@email.com',
      password: 'x',
    }));
    expect((await post('login', { email: 'outro@email.com', password: 'x' })).status).toBe(200);
  });

  it(`limita por IP a ${AUTH_THROTTLE.ip.limit} requisições por minuto, mesmo trocando o e-mail`, async () => {
    const limit = AUTH_THROTTLE.ip.limit;
    const result = await statuses(limit + 1, 'login', (i) => ({
      email: `user${i}@email.com`,
      password: 'x',
    }));

    expect(result.slice(0, limit)).toEqual(Array(limit).fill(200));
    expect(result[limit]).toBe(429);
  });

  it(`forgot-password aceita só ${AUTH_THROTTLE.forgotPasswordEmail.limit} pedidos por e-mail (protege a cota do EmailJS)`, async () => {
    const limit = AUTH_THROTTLE.forgotPasswordEmail.limit;
    const result = await statuses(limit + 1, 'forgot-password', () => ({
      email: 'mariana@email.com',
    }));

    expect(result.slice(0, limit)).toEqual(Array(limit).fill(204));
    expect(result[limit]).toBe(429);
    expect(authService.forgotPassword).toHaveBeenCalledTimes(limit);
  });

  it('cadastro não usa o contador por e-mail, só o por IP', async () => {
    const result = await statuses(AUTH_THROTTLE.email.limit + 1, 'register', () => ({
      email: 'mesmo@email.com',
    }));
    expect(result.every((s) => s === 201)).toBe(true);
  });
});

describe('AuthController — cookie de sessão do navegador (RF-102)', () => {
  let app: INestApplication;
  let baseUrl: string;
  const authService = {
    register: jest.fn().mockResolvedValue({ accessToken: 'jwt-do-cadastro' }),
    login: jest.fn().mockResolvedValue({ accessToken: 'jwt-do-login' }),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
  };
  const config = { get: (_key: string, padrao?: unknown) => padrao };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(authThrottlerOptions)],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.listen(0, '127.0.0.1');
    baseUrl = `${await app.getUrl()}`.replace('[::1]', '127.0.0.1');
  });

  afterEach(() => app.close());

  const post = (path: string, body: object = {}) =>
    fetch(`${baseUrl}/auth/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('o login grava o token em cookie HttpOnly, SameSite=Lax', async () => {
    const response = await post('login', { email: 'mariana@email.com', password: 'x' });

    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('passflow_session=jwt-do-login');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//i);
  });

  it('fora de produção o cookie não exige HTTPS (Secure desligado)', async () => {
    const response = await post('login', { email: 'mariana@email.com', password: 'x' });

    expect(response.headers.get('set-cookie')).not.toMatch(/Secure/i);
  });

  it('o cadastro também já deixa a sessão do navegador aberta', async () => {
    const response = await post('register', {
      name: 'Mariana Lopes',
      email: 'mariana@email.com',
      password: 'senhaForte123',
    });

    expect(response.headers.get('set-cookie')).toContain('passflow_session=jwt-do-cadastro');
  });

  it('o corpo continua trazendo o accessToken (o aplicativo móvel depende dele)', async () => {
    const response = await post('login', { email: 'mariana@email.com', password: 'x' });

    await expect(response.json()).resolves.toEqual({ accessToken: 'jwt-do-login' });
  });

  it('o logout apaga o cookie e responde 204', async () => {
    const response = await post('logout');

    expect(response.status).toBe(204);
    // valor vazio + data no passado = pedido de remoção
    expect(response.headers.get('set-cookie')).toMatch(/passflow_session=;/);
  });

  it('o logout não entra no limite de tentativas (sair nunca pode ser bloqueado)', async () => {
    const codigos: number[] = [];
    for (let i = 0; i < AUTH_THROTTLE.ip.limit + 5; i++) {
      codigos.push((await post('logout')).status);
    }

    expect(codigos.every((codigo) => codigo === 204)).toBe(true);
  });
});

describe('emailTracker', () => {
  it('usa o e-mail normalizado ou, sem e-mail, o IP', () => {
    expect(emailTracker({ body: { email: ' A@B.com ' }, ip: '1.1.1.1' })).toBe('email:a@b.com');
    expect(emailTracker({ body: {}, ip: '1.1.1.1' })).toBe('ip:1.1.1.1');
    expect(emailTracker({ body: { email: 123 }, ip: '1.1.1.1' })).toBe('ip:1.1.1.1');
  });
});
