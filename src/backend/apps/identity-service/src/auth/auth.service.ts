import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload, UserRole } from '@passflow/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { NotificationsService } from '../notifications/notifications.service';
import { BCRYPT_ROUNDS, generateResetToken, hashPassword, hashResetToken } from '../users/password';
import { User } from '../users/user.schema';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { RegisterDto } from './dto/register.dto';

/** Validade do link de redefinição de senha. */
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

/**
 * Hash usado no login quando o e-mail não existe: o bcrypt roda do mesmo jeito,
 * então o tempo de resposta não revela quais e-mails estão cadastrados.
 */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), BCRYPT_ROUNDS);

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: Pick<User, 'id' | 'name' | 'email' | 'role'>;
}

@Injectable()
export class AuthService {
  /** Página do front que recebe o token (PASSWORD_RESET_URL). Validada ao subir o serviço. */
  private readonly passwordResetUrl: URL;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly notificationsService: NotificationsService,
  ) {
    // Falha na inicialização, e não no meio do forgot-password: um 500 só para
    // e-mails cadastrados revelaria quem tem conta.
    this.passwordResetUrl = new URL(this.config.getOrThrow<string>('PASSWORD_RESET_URL'));
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    if (await this.usersService.emailExists(dto.email)) {
      throw new ConflictException('E-mail já cadastrado');
    }
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      passwordHash: await hashPassword(dto.password),
      role: dto.role ?? UserRole.CUSTOMER,
      document: dto.document ?? null,
    });
    return this.buildResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    // Mesma mensagem e mesmo custo (bcrypt) para e-mail inexistente e senha errada:
    // nem a resposta nem o tempo revelam quais e-mails existem
    const passwordOk = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !passwordOk) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }
    return this.buildResponse(user);
  }

  /** RF-102 — gera um token de uso único e envia o link. Não informa se o e-mail existe. */
  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const { token, tokenHash } = generateResetToken();
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    const found = await this.usersService.setPasswordResetToken(dto.email, tokenHash, expiresAt);
    if (!found) return;

    const resetLink = new URL(this.passwordResetUrl);
    resetLink.searchParams.set('token', token);
    // Sem await: esperar o EmailJS deixaria a resposta mais lenta só para e-mails
    // cadastrados. Falhas de envio já são logadas pelo NotificationsService.
    void this.notificationsService.sendEmailNotification(
      dto.email,
      'Recuperação de Senha',
      `Você solicitou a recuperação de senha. Acesse o link para redefinir: ${resetLink.href}`,
    );
  }

  /** RF-102 — troca a senha se o token existir e não tiver vencido. */
  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const changed = await this.usersService.resetPasswordWithToken(
      hashResetToken(dto.token),
      await hashPassword(dto.newPassword),
    );
    if (!changed) throw new BadRequestException('Link de redefinição inválido ou expirado');
  }

  private async buildResponse(user: User): Promise<AuthResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizerId: user.organizerId ?? null,
    };
    return {
      accessToken: await this.jwt.signAsync(payload),
      tokenType: 'Bearer',
      expiresIn: Number(this.config.get('JWT_EXPIRES_IN_SECONDS', 3600)),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}
