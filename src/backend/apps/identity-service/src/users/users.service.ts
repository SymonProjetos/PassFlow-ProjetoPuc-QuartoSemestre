import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { AuthUser, isDuplicateKeyError, UserRole } from '@passflow/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateStaffUserDto } from './dto/create-staff-user.dto';
import { CreateTeamMemberDto } from './dto/create-team-member.dto';
import { RequestEmailChangeDto } from './dto/email-change.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { generateResetToken, hashPassword, hashResetToken } from './password';
import { User, UserDocument } from './user.schema';

/** Filtro de conta ativa. Documentos antigos, sem o campo, também casam com `null`. */
const ACTIVE = { deletedAt: null };

/** Validade do link de confirmação de troca de e-mail. */
const EMAIL_CHANGE_TTL_MS = 30 * 60 * 1000;

/**
 * Momento a partir do qual os tokens voltam a valer. Truncado no segundo porque o
 * `iat` do JWT é em segundos: um login feito logo depois, no mesmo segundo, continua válido.
 */
function sessionsValidFromNow(): Date {
  return new Date(Math.floor(Date.now() / 1000) * 1000);
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
  ) {}

  async findById(id: string): Promise<UserDocument> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  /** Igual a findById, mas conta excluída (RF-103) responde 404. */
  async findActiveById(id: string): Promise<UserDocument> {
    const user = await this.users.findOne({ _id: id, ...ACTIVE });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  /** Inclui o passwordHash (select: false no schema) — uso interno do login. */
  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email: email.toLowerCase(), ...ACTIVE }).select('+passwordHash');
  }

  async emailExists(email: string): Promise<boolean> {
    return (await this.users.exists({ email: email.toLowerCase() })) !== null;
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    document?: string | null;
    organizerId?: string | null;
  }): Promise<UserDocument> {
    try {
      const created = await this.users.create(data);
      return this.findById(created.id); // relê sem o passwordHash
    } catch (err) {
      // corrida entre dois cadastros com o mesmo e-mail: o índice único decide
      if (isDuplicateKeyError(err)) throw new ConflictException('E-mail já cadastrado');
      throw err;
    }
  }

  /**
   * RF-101 — atualiza nome e/ou senha. Trocar a senha exige a senha atual.
   * O hash lido entra no filtro do update: se a senha mudou em outra sessão
   * entre a conferência e a gravação, nada é salvo (sem "ler, conferir e salvar").
   */
  async updateProfile(user: AuthUser, dto: UpdateProfileDto): Promise<UserDocument> {
    if (dto.name === undefined && dto.newPassword === undefined && dto.document === undefined) {
      throw new BadRequestException('Informe ao menos um campo para atualizar');
    }

    const filter: Record<string, unknown> = { _id: user.id, ...ACTIVE };
    const set: Record<string, unknown> = {};
    if (dto.name !== undefined) set.name = dto.name;

    if (dto.document !== undefined) {
      // RF-101 — o CPF é definido só uma vez: se a conta já tem documento, não deixa
      // trocar. `filter.document = null` garante a regra mesmo em acessos concorrentes.
      const atual = await this.users.findOne({ _id: user.id, ...ACTIVE });
      if (!atual) throw new NotFoundException('Usuário não encontrado');
      if (atual.document) {
        if (atual.document !== dto.document) {
          throw new BadRequestException('O CPF já foi definido e não pode ser alterado');
        }
        // mesmo valor já salvo: nada a gravar
      } else {
        set.document = dto.document;
        filter.document = null;
      }
    }

    if (dto.newPassword !== undefined) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Informe a senha atual para trocar a senha');
      }
      const current = await this.users.findOne(filter).select('+passwordHash');
      if (!current) throw new NotFoundException('Usuário não encontrado');
      if (!(await bcrypt.compare(dto.currentPassword, current.passwordHash))) {
        // 400 e não 401: o front trata 401 como sessão expirada e manda para o login
        throw new BadRequestException('Senha atual incorreta');
      }
      filter.passwordHash = current.passwordHash;
      set.passwordHash = await hashPassword(dto.newPassword);
      // senha trocada invalida qualquer link de redefinição pendente e encerra as
      // sessões abertas (inclusive a atual: o front faz login de novo com a senha nova)
      set.passwordResetTokenHash = null;
      set.passwordResetExpiresAt = null;
      set.sessionsValidFrom = sessionsValidFromNow();
    }

    // Só documento com o mesmo valor já salvo: nada a atualizar.
    if (Object.keys(set).length === 0) {
      return this.findActiveById(user.id);
    }

    const updated = await this.users.findOneAndUpdate(filter, { $set: set }, { new: true });
    if (!updated) {
      if (filter.passwordHash) {
        throw new ConflictException('A senha foi alterada em outra sessão. Tente novamente');
      }
      if (filter.document === null) {
        throw new BadRequestException('O CPF já foi definido e não pode ser alterado');
      }
      throw new NotFoundException('Usuário não encontrado');
    }
    return updated;
  }

  /**
   * RF-103 — exclusão de conta (LGPD). Os dados pessoais são anonimizados em vez de
   * apagar o documento, para não quebrar pedidos e ingressos de outros serviços que
   * guardam o userId. A senha vira um hash aleatório (ninguém consegue logar), o
   * e-mail original fica livre para um novo cadastro, o CPF/CNPJ e o token de push do aparelho
   * é apagado (a conta excluída não recebe mais notificações) e os tokens já
   * emitidos deixam de valer no gateway.
   */
  async deleteAccount(user: AuthUser): Promise<void> {
    const result = await this.users.updateOne(
      { _id: user.id, ...ACTIVE },
      {
        $set: {
          name: 'Usuário removido',
          email: `removido+${user.id}@passflow.invalid`,
          passwordHash: await hashPassword(randomBytes(32).toString('hex')),
          document: null,
          pushToken: null,
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
          sessionsValidFrom: sessionsValidFromNow(),
          deletedAt: new Date(),
        },
      },
    );
    if (result.matchedCount === 0) throw new NotFoundException('Usuário não encontrado');
  }

  /** RF-101 — ADMIN cria contas de equipe (gate_operator, box_office). */
  async createStaff(dto: CreateStaffUserDto): Promise<UserDocument> {
    if (await this.emailExists(dto.email)) {
      throw new ConflictException('E-mail já cadastrado');
    }
    return this.create({
      name: dto.name,
      email: dto.email,
      passwordHash: await hashPassword(dto.password),
      role: dto.role,
    });
  }

  /**
   * RF-101 — Configurações da Conta do organizador: atualiza o Perfil da Empresa.
   * Só grava os campos informados; o CPF/CNPJ e o e-mail de login continuam definidos
   * no cadastro (não entram aqui) e o financeiro fica a cargo do Stripe.
   */
  async updateOrganization(user: AuthUser, dto: UpdateOrganizationDto): Promise<UserDocument> {
    const campos = ['name', 'contactEmail', 'phone'] as const;
    const set: Record<string, unknown> = {};
    for (const campo of campos) {
      if (dto[campo] !== undefined) set[campo] = dto[campo];
    }
    if (Object.keys(set).length === 0) {
      throw new BadRequestException('Informe ao menos um campo para atualizar');
    }

    const updated = await this.users.findOneAndUpdate(
      { _id: user.id, ...ACTIVE },
      { $set: set },
      { new: true },
    );
    if (!updated) throw new NotFoundException('Usuário não encontrado');
    return updated;
  }

  /**
   * RF-101 — resolve o id do organizador "dono" da equipe para quem acessa a Gestão de
   * Equipe. Para o ORGANIZER é o próprio id; para o ORG_ADMIN (que ajuda a gerenciar a
   * organização) é o `organizerId` gravado na sua conta. Qualquer outro perfil é barrado.
   */
  async resolveOrganizerId(user: AuthUser): Promise<string> {
    if (user.role === UserRole.ORGANIZER) return user.id;
    if (user.role === UserRole.ORG_ADMIN) {
      const doc = await this.findActiveById(user.id);
      if (doc.organizerId) return doc.organizerId;
    }
    throw new ForbiddenException('Perfil sem permissão para gerenciar a equipe');
  }

  /** RF-101 — Gestão de Equipe: membros (org_admin/portaria/bilheteria) de um organizador. */
  async listTeam(organizerId: string): Promise<UserDocument[]> {
    return this.users.find({ organizerId, ...ACTIVE }).sort({ createdAt: 1 });
  }

  /**
   * RF-101 — organizador adiciona um membro à própria equipe. Gera uma senha
   * temporária (o organizador a repassa ao colaborador, que a troca no primeiro acesso)
   * e marca `organizerId` para que o membro só apareça e só possa ser removido pelo dono.
   * A senha crua é devolvida UMA vez a quem criou e nunca é relida do banco (lá fica só o hash).
   */
  async addTeamMember(
    organizerId: string,
    dto: CreateTeamMemberDto,
  ): Promise<{ member: UserDocument; temporaryPassword: string }> {
    if (await this.emailExists(dto.email)) {
      throw new ConflictException('E-mail já cadastrado');
    }
    const temporaryPassword = randomBytes(9).toString('base64url'); // 12 caracteres
    const member = await this.create({
      name: dto.name,
      email: dto.email,
      passwordHash: await hashPassword(temporaryPassword),
      role: dto.role,
      organizerId,
    });
    return { member, temporaryPassword };
  }

  /**
   * RF-101 — organizador remove um membro da equipe. Como o id do operador fica
   * registrado nos ingressos que ele validou, os dados pessoais são anonimizados
   * (igual à exclusão de conta, RF-103) em vez de apagar o documento. O filtro por
   * `organizerId` garante que um organizador só remove membros da própria equipe.
   */
  async removeTeamMember(organizerId: string, memberId: string): Promise<void> {
    const result = await this.users.updateOne(
      { _id: memberId, organizerId, ...ACTIVE },
      {
        $set: {
          name: 'Membro removido',
          email: `removido+${memberId}@passflow.invalid`,
          passwordHash: await hashPassword(randomBytes(32).toString('hex')),
          pushToken: null,
          sessionsValidFrom: sessionsValidFromNow(),
          deletedAt: new Date(),
        },
      },
    );
    if (result.matchedCount === 0) throw new NotFoundException('Membro não encontrado');
  }

  /**
   * RF-101 — inicia a troca do e-mail de login. Exige a senha atual, confere que o novo
   * e-mail está livre e o guarda como pendente com um token de uso único; o link de
   * confirmação vai para o NOVO e-mail (prova que o usuário o controla). A troca só se
   * efetiva em confirmEmailChange.
   */
  async requestEmailChange(user: AuthUser, dto: RequestEmailChangeDto): Promise<void> {
    const novoEmail = dto.newEmail.toLowerCase().trim();
    const atual = await this.users.findOne({ _id: user.id, ...ACTIVE }).select('+passwordHash');
    if (!atual) throw new NotFoundException('Usuário não encontrado');
    if (!(await bcrypt.compare(dto.currentPassword, atual.passwordHash))) {
      // 400 e não 401: o front trata 401 como sessão expirada e manda para o login
      throw new BadRequestException('Senha atual incorreta');
    }
    if (novoEmail === atual.email) {
      throw new BadRequestException('O novo e-mail é igual ao atual');
    }
    if (await this.emailExists(novoEmail)) {
      throw new ConflictException('E-mail já cadastrado');
    }

    const { token, tokenHash } = generateResetToken();
    await this.users.updateOne(
      { _id: user.id, ...ACTIVE },
      {
        $set: {
          pendingEmail: novoEmail,
          emailChangeTokenHash: tokenHash,
          emailChangeExpiresAt: new Date(Date.now() + EMAIL_CHANGE_TTL_MS),
        },
      },
    );

    const link = new URL(
      this.config.get('EMAIL_CHANGE_URL', 'http://localhost:3100/confirmar-email'),
    );
    link.searchParams.set('token', token);
    // Sem await: envio best-effort (falhas já são logadas pelo NotificationsService).
    void this.notifications.sendEmailNotification(
      novoEmail,
      'Confirmação de alteração de e-mail',
      `Você pediu para alterar o e-mail de acesso da sua conta PassFlow. Confirme pelo link (válido por 30 minutos): ${link.href}`,
    );
  }

  /**
   * RF-101 — efetiva a troca pelo token do link. Uma única operação condicional: o token
   * precisa existir e não ter vencido; o e-mail pendente vira o e-mail de login e o token
   * é apagado (uso único). O índice único de e-mail garante que ninguém tomou o endereço
   * nesse meio-tempo.
   */
  async confirmEmailChange(token: string): Promise<void> {
    let result;
    try {
      result = await this.users.updateOne(
        {
          emailChangeTokenHash: hashResetToken(token),
          emailChangeExpiresAt: { $gt: new Date() },
          ...ACTIVE,
        },
        [
          {
            $set: {
              email: '$pendingEmail',
              pendingEmail: null,
              emailChangeTokenHash: null,
              emailChangeExpiresAt: null,
            },
          },
        ],
      );
    } catch (err) {
      if (isDuplicateKeyError(err)) throw new ConflictException('E-mail já cadastrado');
      throw err;
    }
    if (result.modifiedCount === 0) {
      throw new BadRequestException('Link de confirmação inválido ou expirado');
    }
  }

  /**
   * RF-102 — grava o hash do token de redefinição. Retorna false se o e-mail não
   * pertence a uma conta ativa (quem chama não deve revelar isso ao cliente).
   */
  async setPasswordResetToken(email: string, tokenHash: string, expiresAt: Date): Promise<boolean> {
    const result = await this.users.updateOne(
      { email: email.toLowerCase(), ...ACTIVE },
      { $set: { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: expiresAt } },
    );
    return result.matchedCount > 0;
  }

  /**
   * RF-102 — troca a senha pelo token. Um único update condicional: o token só vale
   * se existir e não tiver vencido, e é apagado na mesma operação (uso único).
   */
  async resetPasswordWithToken(tokenHash: string, passwordHash: string): Promise<boolean> {
    const result = await this.users.updateOne(
      { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() }, ...ACTIVE },
      {
        $set: {
          passwordHash,
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
          sessionsValidFrom: sessionsValidFromNow(),
        },
      },
    );
    return result.modifiedCount > 0;
  }

  /**
   * Sessão ainda vale? A conta precisa estar ativa e o token ter sido emitido
   * depois da última troca/redefinição de senha. Uma única consulta, sem ler o documento.
   */
  async isSessionActive(userId: string, issuedAt: number | undefined): Promise<boolean> {
    if (issuedAt === undefined) return false;
    const found = await this.users.exists({
      _id: userId,
      ...ACTIVE,
      $or: [
        { sessionsValidFrom: null },
        { sessionsValidFrom: { $lte: new Date(issuedAt * 1000) } },
      ],
    });
    return found !== null;
  }

  //RF-120
  async updatePushToken(userId: string, token: string) {
    return await this.users.findByIdAndUpdate(
      userId,
      { $set: { pushToken: token } },
      { new: true },
    );
  }

  //RF-115
  async findByEmail(email: string): Promise<UserDocument> {
    const user = await this.users.findOne({ email: email.toLowerCase(), ...ACTIVE });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  /** Resumo básico (id, nome, e-mail) para exibição em relatórios/vendas de organizadores. */
  async findSummaryByIds(
    ids: string[],
  ): Promise<Array<{ id: string; name: string; email: string }>> {
    const validIds = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) return [];

    const docs = await this.users.find({ _id: { $in: validIds } }).select('name email');
    return docs.map((doc) => ({
      id: doc.id,
      name: doc.name,
      email: doc.email,
    }));
  }
}
