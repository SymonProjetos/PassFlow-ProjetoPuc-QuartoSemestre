import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthUser, UserRole } from '@passflow/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController — GET /users/me/session', () => {
  const usersService = { isSessionActive: jest.fn() };
  const controller = new UsersController(usersService as unknown as UsersService);
  const user: AuthUser = {
    id: 'u1',
    email: 'mariana@email.com',
    role: UserRole.CUSTOMER,
    issuedAt: 1_790_000_000,
  };

  beforeEach(() => jest.resetAllMocks());

  it('responde sem corpo (204) quando a sessão vale', async () => {
    usersService.isSessionActive.mockResolvedValue(true);
    await expect(controller.session(user)).resolves.toBeUndefined();
    expect(usersService.isSessionActive).toHaveBeenCalledWith('u1', 1_790_000_000);
  });

  it('responde 401 quando a sessão foi encerrada', async () => {
    usersService.isSessionActive.mockResolvedValue(false);
    await expect(controller.session(user)).rejects.toThrow(
      new UnauthorizedException('Sessão encerrada. Faça login novamente'),
    );
  });
});

describe('UsersController — Gestão de Equipe (RF-101)', () => {
  const usersService = {
    resolveOrganizerId: jest.fn(),
    listTeam: jest.fn(),
    addTeamMember: jest.fn(),
    removeTeamMember: jest.fn(),
  };
  const controller = new UsersController(usersService as unknown as UsersService);

  const organizer: AuthUser = { id: 'org1', email: 'org@e.com', role: UserRole.ORGANIZER };
  const orgAdmin: AuthUser = { id: 'adm1', email: 'adm@e.com', role: UserRole.ORG_ADMIN };

  beforeEach(() => jest.resetAllMocks());

  it('lista a equipe pelo organizador resolvido (ORG_ADMIN vê a equipe do dono)', async () => {
    usersService.resolveOrganizerId.mockResolvedValue('org1');
    usersService.listTeam.mockResolvedValue([{ id: 'm1' }]);

    await controller.listTeam(orgAdmin);

    expect(usersService.resolveOrganizerId).toHaveBeenCalledWith(orgAdmin);
    expect(usersService.listTeam).toHaveBeenCalledWith('org1');
  });

  it('o ORGANIZER pode criar um Administrador da Organização', async () => {
    usersService.resolveOrganizerId.mockResolvedValue('org1');
    usersService.addTeamMember.mockResolvedValue({
      member: { toJSON: () => ({ id: 'm1', role: UserRole.ORG_ADMIN }) },
      temporaryPassword: 'tmp',
    });

    const dto = { name: 'Nova Admin', email: 'nova@e.com', role: UserRole.ORG_ADMIN } as never;
    const result = await controller.addTeamMember(organizer, dto);

    expect(usersService.addTeamMember).toHaveBeenCalledWith('org1', dto);
    expect(result).toEqual({ id: 'm1', role: UserRole.ORG_ADMIN, temporaryPassword: 'tmp' });
  });

  it('o ORG_ADMIN NÃO pode criar outro Administrador da Organização (sem escalonamento)', async () => {
    usersService.resolveOrganizerId.mockResolvedValue('org1');

    const dto = { name: 'Outro', email: 'outro@e.com', role: UserRole.ORG_ADMIN } as never;
    await expect(controller.addTeamMember(orgAdmin, dto)).rejects.toBeInstanceOf(ForbiddenException);
    expect(usersService.addTeamMember).not.toHaveBeenCalled();
  });

  it('o ORG_ADMIN pode criar operadores de portaria', async () => {
    usersService.resolveOrganizerId.mockResolvedValue('org1');
    usersService.addTeamMember.mockResolvedValue({
      member: { toJSON: () => ({ id: 'm2', role: UserRole.GATE_OPERATOR }) },
      temporaryPassword: 'tmp',
    });

    const dto = { name: 'Portaria', email: 'p@e.com', role: UserRole.GATE_OPERATOR } as never;
    await controller.addTeamMember(orgAdmin, dto);

    expect(usersService.addTeamMember).toHaveBeenCalledWith('org1', dto);
  });

  it('remove um membro pelo organizador resolvido', async () => {
    usersService.resolveOrganizerId.mockResolvedValue('org1');

    await controller.removeTeamMember(orgAdmin, 'm1');

    expect(usersService.removeTeamMember).toHaveBeenCalledWith('org1', 'm1');
  });
});
