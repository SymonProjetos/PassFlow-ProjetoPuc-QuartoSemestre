import { ForbiddenException } from '@nestjs/common';
import { AuthUser, UserRole } from '@passflow/common';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

describe('Criação de eventos — autorização', () => {
  const create = jest.fn();
  const controller = new EventsController({ create } as unknown as EventsService);
  const dto = {} as CreateEventDto;
  const user = (role: UserRole): AuthUser => ({ id: 'user-1', email: 'user@example.com', role });

  beforeEach(() => create.mockReset());

  it('permite ao organizador criar evento em seu nome', () => {
    controller.create(dto, user(UserRole.ORGANIZER));
    expect(create).toHaveBeenCalledWith(dto, 'user-1');
  });

  it.each([UserRole.ADMIN, UserRole.ORG_ADMIN, UserRole.CUSTOMER])('nega criação ao perfil %s', (role) => {
    expect(() => controller.create(dto, user(role))).toThrow(ForbiddenException);
    expect(create).not.toHaveBeenCalled();
  });
});

describe('Listagem "Meus Eventos" — resolve o organizador dono (RF-119)', () => {
  const listByOrganizer = jest.fn();
  const controller = new EventsController({ listByOrganizer } as unknown as EventsService);

  beforeEach(() => listByOrganizer.mockReset());

  it('usa o próprio id quando é o organizador', () => {
    controller.mine({ id: 'org-1', email: 'o@example.com', role: UserRole.ORGANIZER, organizerId: null });
    expect(listByOrganizer).toHaveBeenCalledWith('org-1');
  });

  it('usa o id do organizador dono quando é administrador da organização', () => {
    controller.mine({
      id: 'admin-1',
      email: 'a@example.com',
      role: UserRole.ORG_ADMIN,
      organizerId: 'org-1',
    });
    expect(listByOrganizer).toHaveBeenCalledWith('org-1');
  });

  it('usa o vínculo do operador e rejeita operador sem vínculo', () => {
    controller.mine({ id: 'op-1', email: 'o@example.com', role: UserRole.GATE_OPERATOR, organizerId: 'org-1' });
    expect(listByOrganizer).toHaveBeenCalledWith('org-1');
    expect(() => controller.mine({ id: 'op-2', email: 'o@example.com', role: UserRole.GATE_OPERATOR })).toThrow(ForbiddenException);
  });
});
