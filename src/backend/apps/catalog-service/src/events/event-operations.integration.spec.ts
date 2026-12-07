import { ConflictException, INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { AuthUser, EventOperationsClient, JwtAuthGuard, QUEUES, RolesGuard, UserRole } from '@passflow/common';
import { ReservationsService } from '../../../inventory-service/src/reservations/reservations.service';
import { CheckinService } from '../../../tickets-service/src/checkin/checkin.service';
import { Event, EventStatus } from './event.schema';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

describe('Controles de evento — HTTP e integração entre serviços', () => {
  let app: INestApplication;
  let baseUrl: string;
  let jwt: JwtService;
  const eventId = '507f1f77bcf86cd799439011';
  const sectorId = '507f1f77bcf86cd799439012';
  let event: {
    id: string;
    organizerId: string;
    startsAt: Date;
    endsAt?: Date | null;
    status: EventStatus;
    salesEnabled: boolean;
    checkinEnabled: boolean;
    save: jest.Mock;
  };
  const model = { findById: jest.fn(), find: jest.fn() };
  const user = (role: UserRole, id: string, organizerId?: string): AuthUser => ({
    id, role, email: 'teste@example.com', organizerId,
  });
  const owner = user(UserRole.ORGANIZER, 'organizer-1');
  const linkedAdmin = user(UserRole.ORG_ADMIN, 'admin-1', owner.id);
  const otherAdmin = user(UserRole.ORG_ADMIN, 'admin-2', 'other-organizer');
  const gate = user(UserRole.GATE_OPERATOR, 'gate-1', owner.id);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'test-only-secret' })],
      controllers: [EventsController],
      providers: [
        EventsService,
        { provide: getModelToken(Event.name), useValue: model },
        { provide: QUEUES.INVENTORY, useValue: {} },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    jwt = moduleRef.get(JwtService);
    const reflector = moduleRef.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(jwt, reflector), new RolesGuard(reflector));
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    event = {
      id: eventId, organizerId: owner.id, startsAt: new Date(Date.now() - 60_000),
      status: EventStatus.PUBLISHED, salesEnabled: true, checkinEnabled: true,
      save: jest.fn().mockResolvedValue(undefined),
    };
    model.findById.mockResolvedValue(event);
    model.find.mockReturnValue({ select: () => ({ sort: async () => [event] }) });
  });

  afterAll(async () => { await app?.close(); });

  function request(path: string, method: string, actor?: AuthUser, body?: unknown) {
    const token = actor && jwt.sign({ sub: actor.id, role: actor.role, email: actor.email, organizerId: actor.organizerId });
    return fetch(`${baseUrl}/api/v1${path}`, {
      method,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  it('restringe operações ao organizador e ao administrador vinculado', async () => {
    expect((await request(`/events/${eventId}/operations`, 'PATCH', undefined, { salesEnabled: false })).status).toBe(401);
    for (const actor of [gate, user(UserRole.CUSTOMER, 'cliente'), user(UserRole.BOX_OFFICE, 'bilheteria'), user(UserRole.ADMIN, 'admin-plataforma')]) {
      expect((await request(`/events/${eventId}/operations`, 'PATCH', actor, { salesEnabled: false })).status).toBe(403);
    }
    expect((await request(`/events/${eventId}/operations`, 'PATCH', otherAdmin, { salesEnabled: false })).status).toBe(403);
    expect(event.save).not.toHaveBeenCalled();
    expect((await request(`/events/${eventId}/operations`, 'PATCH', linkedAdmin, { salesEnabled: false })).status).toBe(200);
    expect(event.salesEnabled).toBe(false);
  });

  it('valida o corpo das flags antes de salvar', async () => {
    for (const body of [{ salesEnabled: 'false' }, { checkinEnabled: null }, { flagInexistente: true }, {}]) {
      expect((await request(`/events/${eventId}/operations`, 'PATCH', owner, body)).status).toBe(400);
    }
    expect(event.save).not.toHaveBeenCalled();
  });

  it('permite ao operador consultar eventos da organização vinculada', async () => {
    const response = await request('/events/mine', 'GET', gate);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([expect.objectContaining({ id: eventId })]);
    expect(model.find).toHaveBeenCalledWith({ organizerId: owner.id });
    expect((await request('/events/mine', 'GET', user(UserRole.GATE_OPERATOR, 'sem-vinculo'))).status).toBe(403);
  });

  it('permite encerrar somente ao organizador responsável', async () => {
    expect((await request(`/events/${eventId}/finish`, 'POST', gate)).status).toBe(403);
    expect((await request(`/events/${eventId}/finish`, 'POST', linkedAdmin)).status).toBe(403);
    expect((await request(`/events/${eventId}/finish`, 'POST', user(UserRole.ADMIN, 'admin-plataforma'))).status).toBe(403);
    expect((await request(`/events/${eventId}/finish`, 'POST', user(UserRole.ORGANIZER, 'outro'))).status).toBe(403);
    expect(event.save).not.toHaveBeenCalled();
    expect((await request(`/events/${eventId}/finish`, 'POST', owner)).status).toBe(201);
    expect(event).toMatchObject({ status: EventStatus.FINISHED, salesEnabled: false, checkinEnabled: false });
  });

  it('aplica flags salvas no catálogo aos serviços reais de reserva e check-in', async () => {
    const operations = new EventOperationsClient({ get: () => baseUrl } as unknown as ConfigService);
    const reservations = { create: jest.fn().mockResolvedValue({ id: 'r1', items: [{ sectorId, seatId: null, quantity: 1 }] }) };
    const stock = { reserve: jest.fn().mockResolvedValue(undefined), release: jest.fn() };
    const reservationService = new ReservationsService(reservations as never, stock as never, operations, {} as never);
    const tickets = {
      findOne: jest.fn().mockResolvedValue({ code: 'ticket-1', eventId }),
      findOneAndUpdate: jest.fn().mockResolvedValue({ code: 'ticket-1' }),
    };
    const checkinService = new CheckinService(tickets as never, operations);
    const buyer = user(UserRole.CUSTOMER, 'buyer');
    const dto = { eventId, items: [{ sectorId, quantity: 1 }] };

    expect((await request(`/events/${eventId}/operations`, 'PATCH', owner, { salesEnabled: false, checkinEnabled: false })).status).toBe(200);
    await expect(reservationService.create(dto, buyer)).rejects.toBeInstanceOf(ConflictException);
    await expect(checkinService.validate('ticket-1', gate)).rejects.toBeInstanceOf(ConflictException);
    expect(reservations.create).not.toHaveBeenCalled();
    expect(tickets.findOneAndUpdate).not.toHaveBeenCalled();

    expect((await request(`/events/${eventId}/operations`, 'PATCH', linkedAdmin, { salesEnabled: true, checkinEnabled: true })).status).toBe(200);
    await expect(reservationService.create(dto, buyer)).resolves.toMatchObject({ id: 'r1' });
    await expect(checkinService.validate('ticket-1', gate)).resolves.toMatchObject({ allowed: true });

    event.endsAt = new Date(Date.now() - 1_000);
    await expect(reservationService.create(dto, buyer)).rejects.toBeInstanceOf(ConflictException);
    await expect(checkinService.validate('ticket-1', gate)).rejects.toBeInstanceOf(ConflictException);
  });
});
