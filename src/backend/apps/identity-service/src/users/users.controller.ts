import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles, UserRole, Public } from '@passflow/common';
import { CreateStaffUserDto } from './dto/create-staff-user.dto';
import { CreateTeamMemberDto } from './dto/create-team-member.dto';
import { ConfirmEmailChangeDto, RequestEmailChangeDto } from './dto/email-change.dto';
import { LookupUsersDto } from './dto/lookup-users.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** GET /api/v1/users/me — perfil do usuário logado (RF-101). */
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.usersService.findActiveById(user.id);
  }

  /**
   * GET /api/v1/users/me/session — o token ainda vale? (RF-102, RF-103)
   * Usado pelo API Gateway para barrar tokens emitidos antes de troca de senha ou
   * exclusão da conta, que continuariam válidos pela assinatura até expirar.
   */
  @Get('me/session')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Sessão ativa' })
  @ApiUnauthorizedResponse({ description: 'Sessão encerrada: faça login novamente' })
  async session(@CurrentUser() user: AuthUser): Promise<void> {
    if (!(await this.usersService.isSessionActive(user.id, user.issuedAt))) {
      throw new UnauthorizedException('Sessão encerrada. Faça login novamente');
    }
  }

  /** PATCH /api/v1/users/me — atualizar dados (RF-101). */
  @Patch('me')
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user, dto);
  }

  /** DELETE /api/v1/users/me — excluir conta e anonimizar dados (RF-103). */
  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser) {
    return this.usersService.deleteAccount(user);
  }

  /**
   * POST /api/v1/users/me/email-change — pede a troca do e-mail de login (RF-101).
   * Exige a senha atual; o link de confirmação é enviado ao novo e-mail.
   */
  @Post('me/email-change')
  @HttpCode(HttpStatus.NO_CONTENT)
  requestEmailChange(@CurrentUser() user: AuthUser, @Body() dto: RequestEmailChangeDto) {
    return this.usersService.requestEmailChange(user, dto);
  }

  /**
   * POST /api/v1/users/email-change/confirm — efetiva a troca pelo token do link (RF-101).
   * Público: é aberto a partir do e-mail, com ou sem sessão ativa no navegador.
   */
  @Public()
  @Post('email-change/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  confirmEmailChange(@Body() dto: ConfirmEmailChangeDto) {
    return this.usersService.confirmEmailChange(dto.token);
  }

  /**
   * PATCH /api/v1/users/me/organization — Configurações da Conta do organizador:
   * Perfil da Empresa (RF-101).
   */
  @Roles(UserRole.ORGANIZER)
  @Patch('me/organization')
  updateOrganization(@CurrentUser() user: AuthUser, @Body() dto: UpdateOrganizationDto) {
    return this.usersService.updateOrganization(user, dto);
  }

  /**
   * GET /api/v1/users/me/team — membros da equipe do organizador (RF-101). Acessível
   * ao ORGANIZER e ao ORG_ADMIN, que gerencia a mesma organização.
   */
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Get('me/team')
  async listTeam(@CurrentUser() user: AuthUser) {
    const organizerId = await this.usersService.resolveOrganizerId(user);
    return this.usersService.listTeam(organizerId);
  }

  /**
   * POST /api/v1/users/me/team — adiciona um membro à equipe (RF-101). Devolve o
   * membro criado e a senha temporária, exibida uma única vez para repassar ao
   * colaborador. O ORG_ADMIN pode montar a equipe, mas só o ORGANIZER dono cria outro
   * ORG_ADMIN — evita que um administrador delegado multiplique administradores.
   */
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Post('me/team')
  async addTeamMember(@CurrentUser() user: AuthUser, @Body() dto: CreateTeamMemberDto) {
    const organizerId = await this.usersService.resolveOrganizerId(user);
    if (user.role !== UserRole.ORGANIZER && dto.role === UserRole.ORG_ADMIN) {
      throw new ForbiddenException('Apenas o organizador pode criar um Administrador da Organização');
    }
    const { member, temporaryPassword } = await this.usersService.addTeamMember(organizerId, dto);
    return { ...member.toJSON(), temporaryPassword };
  }

  /** DELETE /api/v1/users/me/team/:id — remove um membro da equipe (RF-101). */
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Delete('me/team/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeTeamMember(@CurrentUser() user: AuthUser, @Param('id') memberId: string) {
    const organizerId = await this.usersService.resolveOrganizerId(user);
    return this.usersService.removeTeamMember(organizerId, memberId);
  }

  /** POST /api/v1/users — ADMIN cria operador de portaria ou bilheteria. */
  @Roles(UserRole.ADMIN)
  @Post()
  createStaff(@Body() dto: CreateStaffUserDto) {
    return this.usersService.createStaff(dto);
  }

  //RF-120
  @Patch(':id/push-token')
  async updatePushToken(@Param('id') userId: string, @Body('token') token: string) {
    return this.usersService.updatePushToken(userId, token);
  }

  //RF-115
  @Public()
  @Get('by-email/:email')
  async getByEmail(@Param('email') email: string) {
    const user = await this.usersService.findByEmail(email);
    return { id: user.id, name: user.name, email: user.email };
  }

  /** POST /api/v1/users/summaries — resolve nome e e-mail por lista de IDs para o painel de vendas. */
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN, UserRole.ADMIN)
  @Post('summaries')
  @HttpCode(HttpStatus.OK)
  summaries(@Body() dto: LookupUsersDto) {
    return this.usersService.findSummaryByIds(dto.ids);
  }
}
