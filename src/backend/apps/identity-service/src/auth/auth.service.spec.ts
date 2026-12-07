import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UserRole } from '@passflow/common';
import * as bcrypt from 'bcryptjs';
import { hashResetToken } from '../users/password';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthService } from './auth.service';

// cópia do módulo real, para poder espionar bcrypt.compare
jest.mock('bcryptjs', () => ({ ...jest.requireActual('bcryptjs') }));

describe('AuthService', () => {
  let service: AuthService;
  const usersService = {
    emailExists: jest.fn(),
    create: jest.fn(),
    findByEmailWithPassword: jest.fn(),
    setPasswordResetToken: jest.fn(),
    resetPasswordWithToken: jest.fn(),
  };
  const notificationsService = { sendEmailNotification: jest.fn() };
  let env: Record<string, unknown>;

  const createService = async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: new JwtService({ secret: 'test-secret' }) },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, def?: unknown) => env[key] ?? def,
            getOrThrow: (key: string) => {
              if (env[key] === undefined) throw new TypeError(`${key} não configurada`);
              return env[key];
            },
          },
        },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();
    return moduleRef.get(AuthService);
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
    env = {
      JWT_EXPIRES_IN_SECONDS: 3600,
      PASSWORD_RESET_URL: 'https://app.passflow.com/reset-password',
    };
    service = await createService();
  });

  it('cadastra usuário com senha em hash e devolve token', async () => {
    usersService.emailExists.mockResolvedValue(false);
    usersService.create.mockImplementation(async (data) => ({ id: 'u1', ...data }));

    const result = await service.register({
      name: 'Mariana',
      email: 'mariana@email.com',
      password: 'senhaForte123',
    });

    const saved = usersService.create.mock.calls[0][0];
    expect(saved.passwordHash).not.toBe('senhaForte123');
    expect(await bcrypt.compare('senhaForte123', saved.passwordHash)).toBe(true);
    expect(saved.role).toBe(UserRole.CUSTOMER);
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejeita e-mail duplicado', async () => {
    usersService.emailExists.mockResolvedValue(true);
    await expect(
      service.register({ name: 'X', email: 'dup@email.com', password: 'senhaForte123' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('faz login com a senha correta e devolve o token sem o hash da senha', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'u1',
      name: 'Mariana',
      email: 'mariana@email.com',
      role: UserRole.CUSTOMER,
      passwordHash: await bcrypt.hash('senhaCorreta1', 4),
    });

    const result = await service.login({ email: 'mariana@email.com', password: 'senhaCorreta1' });

    expect(result).toMatchObject({ tokenType: 'Bearer', expiresIn: 3600 });
    expect(result.user).toEqual({
      id: 'u1',
      name: 'Mariana',
      email: 'mariana@email.com',
      role: UserRole.CUSTOMER,
    });
    const payload = new JwtService({ secret: 'test-secret' }).verify(result.accessToken);
    expect(payload).toMatchObject({ sub: 'u1', email: 'mariana@email.com', role: 'customer' });
  });

  it('rejeita senha incorreta no login', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'u1',
      email: 'mariana@email.com',
      role: UserRole.CUSTOMER,
      passwordHash: await bcrypt.hash('senhaCorreta1', 4),
    });
    await expect(
      service.login({ email: 'mariana@email.com', password: 'senhaErrada1' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejeita e-mail inexistente com a mesma mensagem', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(null);
    await expect(
      service.login({ email: 'nao@existe.com', password: 'qualquer123' }),
    ).rejects.toThrow('E-mail ou senha inválidos');
  });

  it('roda o bcrypt mesmo com e-mail inexistente (tempo de resposta não revela a conta)', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(null);
    const compare = jest.spyOn(jest.requireMock<typeof bcrypt>('bcryptjs'), 'compare');

    await expect(
      service.login({ email: 'nao@existe.com', password: 'qualquer123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(compare).toHaveBeenCalledWith('qualquer123', expect.stringMatching(/^\$2[aby]\$/));
  });

  describe('recuperação de senha (RF-102)', () => {
    it('grava só o hash do token, com validade de 30 minutos', async () => {
      usersService.setPasswordResetToken.mockResolvedValue(true);
      const before = Date.now();

      await service.forgotPassword({ email: 'mariana@email.com' });

      const [email, tokenHash, expiresAt] = usersService.setPasswordResetToken.mock.calls[0];
      expect(email).toBe('mariana@email.com');
      expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
      expect(expiresAt.getTime() - before).toBeGreaterThanOrEqual(30 * 60 * 1000 - 1000);
      expect(expiresAt.getTime() - before).toBeLessThanOrEqual(30 * 60 * 1000 + 1000);
    });

    it('envia por e-mail o link montado com PASSWORD_RESET_URL e o token puro', async () => {
      usersService.setPasswordResetToken.mockResolvedValue(true);

      await service.forgotPassword({ email: 'mariana@email.com' });

      const [to, subject, message] = notificationsService.sendEmailNotification.mock.calls[0];
      expect(to).toBe('mariana@email.com');
      expect(subject).toBe('Recuperação de Senha');
      const link = new URL(message.match(/https?:\/\/\S+/)[0]);
      expect(link.origin + link.pathname).toBe('https://app.passflow.com/reset-password');
      expect(message).not.toContain('localhost');
      // o token do link é o que gera o hash gravado no banco
      const [, tokenHash] = usersService.setPasswordResetToken.mock.calls[0];
      expect(hashResetToken(link.searchParams.get('token')!)).toBe(tokenHash);
    });

    it('preserva parâmetros que já existam em PASSWORD_RESET_URL', async () => {
      env.PASSWORD_RESET_URL = 'https://app.passflow.com/conta?tela=reset';
      service = await createService();
      usersService.setPasswordResetToken.mockResolvedValue(true);

      await service.forgotPassword({ email: 'mariana@email.com' });

      const message: string = notificationsService.sendEmailNotification.mock.calls[0][2];
      const link = new URL(message.match(/https?:\/\/\S+/)![0]);
      expect(link.searchParams.get('tela')).toBe('reset');
      expect(link.searchParams.get('token')).toMatch(/^[0-9a-f]{64}$/);
    });

    it('não espera o envio do e-mail para responder', async () => {
      usersService.setPasswordResetToken.mockResolvedValue(true);
      notificationsService.sendEmailNotification.mockReturnValue(new Promise(() => undefined));

      await expect(service.forgotPassword({ email: 'mariana@email.com' })).resolves.toBeUndefined();
    });

    it('não falha (nem revela) quando o e-mail não existe', async () => {
      usersService.setPasswordResetToken.mockResolvedValue(false);
      await expect(service.forgotPassword({ email: 'nao@existe.com' })).resolves.toBeUndefined();
      expect(notificationsService.sendEmailNotification).not.toHaveBeenCalled();
    });

    it('não sobe sem PASSWORD_RESET_URL configurada', async () => {
      delete env.PASSWORD_RESET_URL;
      await expect(createService()).rejects.toThrow('PASSWORD_RESET_URL');
    });

    it('não sobe com PASSWORD_RESET_URL inválida', async () => {
      env.PASSWORD_RESET_URL = 'reset-password';
      await expect(createService()).rejects.toThrow('Invalid URL');
    });

    it('redefine a senha com o hash do token e a nova senha em bcrypt', async () => {
      usersService.resetPasswordWithToken.mockResolvedValue(true);

      await service.resetPassword({ token: 'token-do-link', newPassword: 'novaSenha123' });

      const [tokenHash, passwordHash] = usersService.resetPasswordWithToken.mock.calls[0];
      expect(tokenHash).toBe(hashResetToken('token-do-link'));
      expect(await bcrypt.compare('novaSenha123', passwordHash)).toBe(true);
    });

    it('rejeita token inválido, vencido ou já usado', async () => {
      usersService.resetPasswordWithToken.mockResolvedValue(false);
      await expect(
        service.resetPassword({ token: 'qualquer', newPassword: 'novaSenha123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
