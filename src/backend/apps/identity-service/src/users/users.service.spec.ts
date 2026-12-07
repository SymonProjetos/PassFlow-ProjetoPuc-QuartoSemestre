import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { AuthUser, UserRole } from '@passflow/common';
import * as bcrypt from 'bcryptjs';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from './user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  const model = {
    findById: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    updateOne: jest.fn(),
    exists: jest.fn(),
    create: jest.fn(),
  };
  const config = { get: jest.fn((_key: string, def?: unknown) => def) };
  const notifications = { sendEmailNotification: jest.fn() };
  const mariana: AuthUser = { id: 'u1', email: 'mariana@email.com', role: UserRole.CUSTOMER };
  const organizadora: AuthUser = { id: 'org1', email: 'org@email.com', role: UserRole.ORGANIZER };

  beforeEach(async () => {
    jest.resetAllMocks();
    config.get.mockImplementation((_key: string, def?: unknown) => def);
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: model },
        { provide: ConfigService, useValue: config },
        { provide: NotificationsService, useValue: notifications },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  describe('updateProfile (RF-101)', () => {
    it('atualiza o nome sem mexer na senha', async () => {
      model.findOneAndUpdate.mockResolvedValue({ id: 'u1', name: 'Mariana Lopes' });

      await service.updateProfile(mariana, { name: 'Mariana Lopes' });

      expect(model.findOne).not.toHaveBeenCalled();
      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'u1', deletedAt: null },
        { $set: { name: 'Mariana Lopes' } },
        { new: true },
      );
    });

    it('exige ao menos um campo', async () => {
      await expect(service.updateProfile(mariana, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('define o CPF quando a conta ainda não tem documento', async () => {
      model.findOne.mockResolvedValue({ id: 'u1', document: null });
      model.findOneAndUpdate.mockResolvedValue({ id: 'u1', document: '11144477735' });

      await service.updateProfile(mariana, { document: '11144477735' });

      const [filter, update] = model.findOneAndUpdate.mock.calls[0];
      // filtro com document:null garante o "definir só uma vez" mesmo em concorrência
      expect(filter).toEqual({ _id: 'u1', deletedAt: null, document: null });
      expect(update.$set).toEqual({ document: '11144477735' });
    });

    it('rejeita trocar um CPF já definido (set-once)', async () => {
      model.findOne.mockResolvedValue({ id: 'u1', document: '11144477735' });

      await expect(
        service.updateProfile(mariana, { document: '52998224725' }),
      ).rejects.toThrow('O CPF já foi definido e não pode ser alterado');
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('não grava quando o CPF enviado é igual ao já salvo', async () => {
      model.findOne.mockResolvedValue({ id: 'u1', document: '11144477735' });

      const resultado = await service.updateProfile(mariana, { document: '11144477735' });

      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
      expect(resultado).toMatchObject({ id: 'u1', document: '11144477735' });
    });

    it('exige a senha atual para trocar a senha', async () => {
      await expect(service.updateProfile(mariana, { newPassword: 'novaSenha123' })).rejects.toThrow(
        'Informe a senha atual para trocar a senha',
      );
    });

    it('rejeita senha atual incorreta', async () => {
      const passwordHash = await bcrypt.hash('senhaCorreta1', 4);
      model.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ passwordHash }) });

      await expect(
        service.updateProfile(mariana, {
          currentPassword: 'errada123',
          newPassword: 'novaSenha123',
        }),
      ).rejects.toThrow('Senha atual incorreta');
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('troca a senha condicionada ao hash lido e invalida link de redefinição', async () => {
      const passwordHash = await bcrypt.hash('senhaCorreta1', 4);
      model.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ passwordHash }) });
      model.findOneAndUpdate.mockResolvedValue({ id: 'u1' });

      await service.updateProfile(mariana, {
        currentPassword: 'senhaCorreta1',
        newPassword: 'novaSenha123',
      });

      const [filter, update] = model.findOneAndUpdate.mock.calls[0];
      expect(filter).toEqual({ _id: 'u1', deletedAt: null, passwordHash });
      expect(await bcrypt.compare('novaSenha123', update.$set.passwordHash)).toBe(true);
      expect(update.$set).toMatchObject({
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
      });
    });

    it('encerra as sessões abertas ao trocar a senha (marca truncada no segundo)', async () => {
      const passwordHash = await bcrypt.hash('senhaCorreta1', 4);
      model.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ passwordHash }) });
      model.findOneAndUpdate.mockResolvedValue({ id: 'u1' });
      const before = Math.floor(Date.now() / 1000) * 1000;

      await service.updateProfile(mariana, {
        currentPassword: 'senhaCorreta1',
        newPassword: 'novaSenha123',
      });

      const validFrom: Date = model.findOneAndUpdate.mock.calls[0][1].$set.sessionsValidFrom;
      expect(validFrom.getTime() % 1000).toBe(0);
      expect(validFrom.getTime()).toBeGreaterThanOrEqual(before);
    });

    it('trocar só o nome não encerra as sessões', async () => {
      model.findOneAndUpdate.mockResolvedValue({ id: 'u1' });
      await service.updateProfile(mariana, { name: 'Mariana Lopes' });
      expect(model.findOneAndUpdate.mock.calls[0][1].$set).not.toHaveProperty('sessionsValidFrom');
    });

    it('detecta senha trocada em outra sessão entre a leitura e a gravação', async () => {
      const passwordHash = await bcrypt.hash('senhaCorreta1', 4);
      model.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ passwordHash }) });
      model.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.updateProfile(mariana, {
          currentPassword: 'senhaCorreta1',
          newPassword: 'novaSenha123',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('responde 404 para conta excluída', async () => {
      model.findOneAndUpdate.mockResolvedValue(null);
      await expect(service.updateProfile(mariana, { name: 'X' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('deleteAccount (RF-103)', () => {
    it('anonimiza os dados pessoais e marca a exclusão', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 1 });

      await service.deleteAccount(mariana);

      const [filter, update] = model.updateOne.mock.calls[0];
      expect(filter).toEqual({ _id: 'u1', deletedAt: null });
      expect(update.$set).toMatchObject({
        name: 'Usuário removido',
        email: 'removido+u1@passflow.invalid',
        document: null,
        pushToken: null,
        passwordResetTokenHash: null,
        sessionsValidFrom: expect.any(Date),
        deletedAt: expect.any(Date),
      });
      expect(update.$set.passwordHash).toMatch(/^\$2[aby]\$/);
    });

    it('responde 404 se a conta já foi excluída', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 0 });
      await expect(service.deleteAccount(mariana)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('createStaff (RF-101)', () => {
    it('cria operador de portaria com senha em hash', async () => {
      model.exists.mockResolvedValue(null);
      model.create.mockResolvedValue({ id: 'op1' });
      model.findById.mockResolvedValue({ id: 'op1', role: UserRole.GATE_OPERATOR });

      await service.createStaff({
        name: 'Diego',
        email: 'Diego@PassFlow.com',
        password: 'senhaForte123',
        role: UserRole.GATE_OPERATOR,
      });

      const saved = model.create.mock.calls[0][0];
      expect(saved.role).toBe(UserRole.GATE_OPERATOR);
      expect(await bcrypt.compare('senhaForte123', saved.passwordHash)).toBe(true);
    });

    it('rejeita e-mail já cadastrado', async () => {
      model.exists.mockResolvedValue({ _id: 'x' });
      await expect(
        service.createStaff({
          name: 'Diego',
          email: 'dup@passflow.com',
          password: 'senhaForte123',
          role: UserRole.BOX_OFFICE,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('updateOrganization (RF-101 — Configurações da Conta)', () => {
    it('grava só os campos informados do Perfil da Empresa', async () => {
      model.findOneAndUpdate.mockResolvedValue({ id: 'org1' });

      await service.updateOrganization(organizadora, {
        contactEmail: 'contato@empresa.com',
        phone: '(31) 99999-9999',
      });

      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'org1', deletedAt: null },
        { $set: { contactEmail: 'contato@empresa.com', phone: '(31) 99999-9999' } },
        { new: true },
      );
    });

    it('exige ao menos um campo', async () => {
      await expect(service.updateOrganization(organizadora, {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('responde 404 para conta inexistente/excluída', async () => {
      model.findOneAndUpdate.mockResolvedValue(null);
      await expect(
        service.updateOrganization(organizadora, { name: 'Nova Empresa' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('resolveOrganizerId (RF-101)', () => {
    it('para o ORGANIZER devolve o próprio id, sem ir ao banco', async () => {
      await expect(service.resolveOrganizerId(organizadora)).resolves.toBe('org1');
      expect(model.findOne).not.toHaveBeenCalled();
    });

    it('para o ORG_ADMIN devolve o organizerId gravado na conta', async () => {
      model.findOne.mockResolvedValue({ id: 'adm1', organizerId: 'org1' });
      const admin: AuthUser = { id: 'adm1', email: 'adm@e.com', role: UserRole.ORG_ADMIN };

      await expect(service.resolveOrganizerId(admin)).resolves.toBe('org1');
    });

    it('barra o ORG_ADMIN sem organizerId', async () => {
      model.findOne.mockResolvedValue({ id: 'adm1', organizerId: null });
      const admin: AuthUser = { id: 'adm1', email: 'adm@e.com', role: UserRole.ORG_ADMIN };

      await expect(service.resolveOrganizerId(admin)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('barra perfis sem acesso à equipe', async () => {
      await expect(service.resolveOrganizerId(mariana)).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('Gestão de Equipe (RF-101)', () => {
    it('lista apenas os membros do organizador, do mais antigo ao mais novo', async () => {
      const sort = jest.fn().mockResolvedValue([{ id: 'm1' }]);
      model.find.mockReturnValue({ sort });

      await service.listTeam('org1');

      expect(model.find).toHaveBeenCalledWith({ organizerId: 'org1', deletedAt: null });
      expect(sort).toHaveBeenCalledWith({ createdAt: 1 });
    });

    it('cria o membro com organizerId e devolve a senha temporária só uma vez', async () => {
      model.exists.mockResolvedValue(null);
      model.create.mockResolvedValue({ id: 'm1' });
      model.findById.mockResolvedValue({ id: 'm1', role: UserRole.GATE_OPERATOR, organizerId: 'org1' });

      const { member, temporaryPassword } = await service.addTeamMember('org1', {
        name: 'Ana Souza',
        email: 'Ana.Souza@Email.com',
        role: UserRole.GATE_OPERATOR,
      });

      const saved = model.create.mock.calls[0][0];
      expect(saved.organizerId).toBe('org1');
      expect(saved.role).toBe(UserRole.GATE_OPERATOR);
      // a senha devolvida é a que de fato abre a conta (confere com o hash salvo)
      expect(await bcrypt.compare(temporaryPassword, saved.passwordHash)).toBe(true);
      expect(member.id).toBe('m1');
    });

    it('rejeita e-mail já cadastrado', async () => {
      model.exists.mockResolvedValue({ _id: 'x' });
      await expect(
        service.addTeamMember('org1', {
          name: 'Ana',
          email: 'dup@email.com',
          role: UserRole.BOX_OFFICE,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(model.create).not.toHaveBeenCalled();
    });

    it('remove só membro do próprio organizador, anonimizando e encerrando as sessões', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 1 });

      await service.removeTeamMember('org1', 'm1');

      const [filter, update] = model.updateOne.mock.calls[0];
      expect(filter).toEqual({ _id: 'm1', organizerId: 'org1', deletedAt: null });
      expect(update.$set).toMatchObject({
        name: 'Membro removido',
        email: 'removido+m1@passflow.invalid',
        deletedAt: expect.any(Date),
        sessionsValidFrom: expect.any(Date),
      });
      expect(update.$set.passwordHash).toMatch(/^\$2[aby]\$/);
    });

    it('responde 404 ao remover membro de outro organizador', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 0 });
      await expect(service.removeTeamMember('org1', 'alheio')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('troca de e-mail (RF-101)', () => {
    async function mockSenhaAtual(senha: string) {
      const passwordHash = await bcrypt.hash(senha, 4);
      model.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({ email: 'mariana@email.com', passwordHash }),
      });
    }

    it('guarda o novo e-mail como pendente com token e envia o link ao novo e-mail', async () => {
      await mockSenhaAtual('senhaForte123');
      model.exists.mockResolvedValue(null); // novo e-mail livre
      model.updateOne.mockResolvedValue({ matchedCount: 1 });

      await service.requestEmailChange(mariana, {
        newEmail: 'Novo@Email.com',
        currentPassword: 'senhaForte123',
      });

      const [filtro, update] = model.updateOne.mock.calls[0];
      expect(filtro).toEqual({ _id: 'u1', deletedAt: null });
      expect(update.$set.pendingEmail).toBe('novo@email.com'); // sempre minúsculas
      expect(update.$set.emailChangeTokenHash).toMatch(/^[0-9a-f]{64}$/);
      expect(update.$set.emailChangeExpiresAt.getTime()).toBeGreaterThan(Date.now());
      // o link vai para o NOVO e-mail (prova de posse)
      expect(notifications.sendEmailNotification).toHaveBeenCalledTimes(1);
      expect(notifications.sendEmailNotification.mock.calls[0][0]).toBe('novo@email.com');
    });

    it('rejeita senha atual incorreta, sem gravar nem enviar e-mail', async () => {
      await mockSenhaAtual('senhaForte123');

      await expect(
        service.requestEmailChange(mariana, {
          newEmail: 'novo@email.com',
          currentPassword: 'errada',
        }),
      ).rejects.toThrow('Senha atual incorreta');
      expect(model.updateOne).not.toHaveBeenCalled();
      expect(notifications.sendEmailNotification).not.toHaveBeenCalled();
    });

    it('rejeita quando o novo e-mail é igual ao atual', async () => {
      await mockSenhaAtual('senhaForte123');
      await expect(
        service.requestEmailChange(mariana, {
          newEmail: 'MARIANA@email.com',
          currentPassword: 'senhaForte123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejeita novo e-mail já cadastrado', async () => {
      await mockSenhaAtual('senhaForte123');
      model.exists.mockResolvedValue({ _id: 'outro' });
      await expect(
        service.requestEmailChange(mariana, {
          newEmail: 'ocupado@email.com',
          currentPassword: 'senhaForte123',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('efetiva a troca quando o token vale: email = pendingEmail e token apagado', async () => {
      model.updateOne.mockResolvedValue({ modifiedCount: 1 });

      await service.confirmEmailChange('a'.repeat(64));

      const [filtro, pipeline] = model.updateOne.mock.calls[0];
      expect(filtro).toMatchObject({
        emailChangeExpiresAt: { $gt: expect.any(Date) },
        deletedAt: null,
      });
      expect(filtro.emailChangeTokenHash).toMatch(/^[0-9a-f]{64}$/);
      expect(pipeline[0].$set).toEqual({
        email: '$pendingEmail',
        pendingEmail: null,
        emailChangeTokenHash: null,
        emailChangeExpiresAt: null,
      });
    });

    it('rejeita token inválido ou expirado', async () => {
      model.updateOne.mockResolvedValue({ modifiedCount: 0 });
      await expect(service.confirmEmailChange('b'.repeat(64))).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('traduz colisão de e-mail (índice único) em conflito', async () => {
      model.updateOne.mockRejectedValue({ code: 11000 });
      await expect(service.confirmEmailChange('c'.repeat(64))).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('redefinição de senha (RF-102)', () => {
    it('só aceita token existente, não vencido, de conta ativa, e o apaga na mesma operação', async () => {
      model.updateOne.mockResolvedValue({ modifiedCount: 1 });

      await expect(service.resetPasswordWithToken('hash-token', 'novo-hash')).resolves.toBe(true);

      const [filter, update] = model.updateOne.mock.calls[0];
      expect(filter).toEqual({
        passwordResetTokenHash: 'hash-token',
        passwordResetExpiresAt: { $gt: expect.any(Date) },
        deletedAt: null,
      });
      expect(update.$set).toEqual({
        passwordHash: 'novo-hash',
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
        // quem tinha a senha antiga (ou um token roubado) perde a sessão
        sessionsValidFrom: expect.any(Date),
      });
    });

    it('indica quando o e-mail não pertence a conta ativa', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 0 });
      await expect(service.setPasswordResetToken('Nao@Existe.com', 'h', new Date())).resolves.toBe(
        false,
      );
      expect(model.updateOne.mock.calls[0][0]).toEqual({
        email: 'nao@existe.com',
        deletedAt: null,
      });
    });
  });

  describe('isSessionActive (revogação de sessões)', () => {
    it('confere conta ativa e token emitido depois da última troca de senha, numa só consulta', async () => {
      model.exists.mockResolvedValue({ _id: 'u1' });

      await expect(service.isSessionActive('u1', 1_790_000_000)).resolves.toBe(true);

      expect(model.exists).toHaveBeenCalledWith({
        _id: 'u1',
        deletedAt: null,
        $or: [
          { sessionsValidFrom: null },
          { sessionsValidFrom: { $lte: new Date(1_790_000_000 * 1000) } },
        ],
      });
    });

    it('sessão encerrada ou conta excluída → false', async () => {
      model.exists.mockResolvedValue(null);
      await expect(service.isSessionActive('u1', 1_790_000_000)).resolves.toBe(false);
    });

    it('token sem iat não é aceito', async () => {
      await expect(service.isSessionActive('u1', undefined)).resolves.toBe(false);
      expect(model.exists).not.toHaveBeenCalled();
    });
  });

  describe('updatePushToken (RF-120)', () => {
    it('atualiza o pushToken do usuário no banco', async () => {
      model.findByIdAndUpdate.mockResolvedValue({
        id: 'usuario_1',
        pushToken: 'token-do-celular-abc',
      });
      const result = await service.updatePushToken('usuario_1', 'token-do-celular-abc');
      expect(model.findByIdAndUpdate).toHaveBeenCalledWith(
        'usuario_1',
        { $set: { pushToken: 'token-do-celular-abc' } },
        { new: true },
      );

      expect(result).toEqual({ id: 'usuario_1', pushToken: 'token-do-celular-abc' });
    });
  });

  describe('findByEmail (RF-115)', () => {
    it('retorna o usuário caso o e-mail exista', async () => {
      model.findOne.mockResolvedValue({ id: 'u1', email: 'mariana@email.com' });

      const user = await service.findByEmail('MARIANA@email.com');

      expect(model.findOne).toHaveBeenCalledWith({ email: 'mariana@email.com', deletedAt: null });
      expect(user.id).toBe('u1');
    });
    it('lança NotFoundException se o e-mail não existir no banco', async () => {
      model.findOne.mockResolvedValue(null);

      await expect(service.findByEmail('nao-existe@email.com')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findSummaryByIds', () => {
    it('deduplica e filtra ObjectIds válidos retornando nome e e-mail', async () => {
      const valid1 = '507f1f77bcf86cd799439011';
      const valid2 = '507f1f77bcf86cd799439012';
      const select = jest.fn().mockResolvedValue([
        { id: valid1, name: 'Amelia Cannoz', email: 'amelia@email.com' },
        { id: valid2, name: 'Lucas Andrade', email: 'lucas@email.com' },
      ]);
      model.find.mockReturnValue({ select });

      const result = await service.findSummaryByIds([valid1, 'invalido', valid1, valid2]);

      expect(model.find).toHaveBeenCalledWith({ _id: { $in: [valid1, valid2] } });
      expect(select).toHaveBeenCalledWith('name email');
      expect(result).toEqual([
        { id: valid1, name: 'Amelia Cannoz', email: 'amelia@email.com' },
        { id: valid2, name: 'Lucas Andrade', email: 'lucas@email.com' },
      ]);
    });

    it('retorna lista vazia sem consultar o banco quando nenhum ID é válido', async () => {
      const result = await service.findSummaryByIds(['nao-e-object-id', '']);

      expect(result).toEqual([]);
      expect(model.find).not.toHaveBeenCalled();
    });
  });
});
