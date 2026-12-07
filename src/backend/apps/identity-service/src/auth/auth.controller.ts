import { Body, Controller, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  clearSessionCookie,
  Public,
  readSessionCookieSettings,
  setSessionCookie,
  type SessionCookieSettings,
} from '@passflow/common';
import { Response } from 'express';
import { AUTH_THROTTLE, TOO_MANY_ATTEMPTS } from './auth-throttle';
import { AuthResponse, AuthService } from './auth.service';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('auth')
@ApiTooManyRequestsResponse({ description: TOO_MANY_ATTEMPTS })
@Public()
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  private settings?: SessionCookieSettings;

  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  /** POST /api/v1/auth/register — cadastro de cliente ou organizador (RF-101). */
  @Post('register')
  @SkipThrottle({ email: true })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    return this.withSessionCookie(await this.authService.register(dto), res);
  }

  /** POST /api/v1/auth/login — retorna o JWT usado em todas as outras APIs (RF-102). */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.withSessionCookie(await this.authService.login(dto), res);
  }

  /**
   * POST /api/v1/auth/logout — encerra a sessão do navegador (RF-102).
   * Só apaga o cookie: o JWT é sem estado e continua válido até expirar, então
   * quem guarda o token (aplicativo móvel) encerra a sessão descartando-o.
   */
  @Post('logout')
  @SkipThrottle({ ip: true, email: true })
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Res({ passthrough: true }) res: Response): void {
    clearSessionCookie(res, this.cookieSettings);
  }

  /**
   * POST /api/v1/auth/forgot-password — envia o link de redefinição de senha (RF-102).
   * Responde 204 mesmo se o e-mail não existir (não revela quais e-mails estão cadastrados).
   */
  @Post('forgot-password')
  @Throttle({ email: AUTH_THROTTLE.forgotPasswordEmail })
  @HttpCode(HttpStatus.NO_CONTENT)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  /** POST /api/v1/auth/reset-password — grava a nova senha usando o token do link (RF-102). */
  @Post('reset-password')
  @SkipThrottle({ email: true })
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  /**
   * Devolve a resposta de autenticação e, de quebra, grava o token no cookie
   * `HttpOnly` usado pelo navegador. O corpo segue inalterado por causa do
   * aplicativo móvel, que lê o `accessToken` e o guarda em armazenamento seguro.
   */
  private withSessionCookie(auth: AuthResponse, res: Response): AuthResponse {
    setSessionCookie(res, auth.accessToken, this.cookieSettings);
    return auth;
  }

  /**
   * Lido uma vez: uma configuração inválida (ex.: SameSite=None sem Secure)
   * derruba a subida do serviço, e não uma requisição de login isolada.
   */
  private get cookieSettings(): SessionCookieSettings {
    this.settings ??= readSessionCookieSettings((key) => this.config.get<string>(key));
    return this.settings;
  }
}
