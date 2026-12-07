import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { AuthUser, EVENTS, QUEUES, UserRole } from '@passflow/common';
import { of } from 'rxjs';
import { model } from 'mongoose';
import { CreateEventDto } from './dto/create-event.dto';
import { Event, EventKind, EventSchema, EventStatus } from './event.schema';
import { EventsService, type EventImageFile } from './events.service';

describe('EventsService (RF-104, RF-105 e RF-106)', () => {
  let service: EventsService;
  const events = {
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
  };
  const inventoryQueue = { emit: jest.fn() };
  const organizer: AuthUser = {
    id: 'organizer-1',
    email: 'organizer@test.com',
    role: UserRole.ORGANIZER,
  };
  const eventId = '507f1f77bcf86cd799439011';

  const seatedEventDto: CreateEventDto = {
    title: 'Show de Teste',
    description: 'Evento criado no teste unitário',
    category: 'show',
    kind: EventKind.SEATED,
    venue: { name: 'Arena Teste', city: 'Belo Horizonte' },
    startsAt: '2026-12-10T20:00:00-03:00',
    sectors: [
      {
        name: 'Pista',
        capacity: 2,
        priceCents: 5000,
        seats: [
          { code: 'A1', row: 'A', number: 1 },
          { code: 'A2', row: 'A', number: 2 },
        ],
      },
    ],
  };

  const createEventDocument = (overrides: Record<string, unknown> = {}) => {
    const event = {
      id: eventId,
      organizerId: organizer.id,
      status: EventStatus.DRAFT,
      kind: EventKind.SEATED,
      venue: { name: 'Arena Teste', city: 'Belo Horizonte' },
      sectors: seatedEventDto.sectors,
      set: jest.fn(),
      save: jest.fn(),
      ...overrides,
    };
    return event;
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getModelToken(Event.name), useValue: events },
        { provide: QUEUES.INVENTORY, useValue: inventoryQueue },
      ],
    }).compile();
    service = moduleRef.get(EventsService);
    inventoryQueue.emit.mockReturnValue(of(undefined));
  });

  it('cria evento seated em rascunho com capacidade e mapa de assentos', async () => {
    const created = { id: eventId, ...seatedEventDto, organizerId: organizer.id, status: EventStatus.DRAFT };
    events.create.mockResolvedValue(created);

    await expect(service.create(seatedEventDto, organizer.id)).resolves.toBe(created);

    expect(events.create).toHaveBeenCalledWith({
      ...seatedEventDto,
      organizerId: organizer.id,
      status: EventStatus.DRAFT,
    });
  });

  it('preserva assentos indisponíveis e aplica disponível por padrão no schema', () => {
    const EventModel = model('EventSeatAvailabilityTest', EventSchema);
    const doc = new EventModel({ ...seatedEventDto, organizerId: organizer.id, sectors: [{
      ...seatedEventDto.sectors[0], seats: [{ code: 'A1' }, { code: 'A2', available: false }],
    }] });
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.sectors[0].seats.map(seat => seat.available)).toEqual([true, false]);
  });

  it('permite à gestão alterar controles somente no evento da própria organização', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);
    await service.updateOperations(eventId, { salesEnabled: false }, organizer);
    expect(event).toMatchObject({ salesEnabled: false });
    expect(event.save).toHaveBeenCalled();
    await expect(service.updateOperations(eventId, { checkinEnabled: false }, { id: 'outro', email: 'x@test.com', role: UserRole.ORGANIZER })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('permite ao organizador dono encerrar um evento publicado e desativa os controles', async () => {
    const event = createEventDocument({ status: EventStatus.PUBLISHED, startsAt: new Date(Date.now() - 1_000) });
    events.findById.mockResolvedValue(event);
    await service.finish(eventId, organizer);
    expect(event).toMatchObject({ status: EventStatus.FINISHED, salesEnabled: false, checkinEnabled: false });
    expect(event.save).toHaveBeenCalled();
  });

  it('rejeita encerramento antes do horário de início', async () => {
    const event = createEventDocument({ status: EventStatus.PUBLISHED, startsAt: new Date(Date.now() + 60_000) });
    events.findById.mockResolvedValue(event);
    await expect(service.finish(eventId, organizer)).rejects.toThrow('O evento só pode ser encerrado após seu início');
    expect(event.save).not.toHaveBeenCalled();
  });

  it('permite encerramento no instante do início', async () => {
    const now = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
    try {
      const event = createEventDocument({ status: EventStatus.PUBLISHED, startsAt: new Date(now) });
      events.findById.mockResolvedValue(event);
      await expect(service.finish(eventId, organizer)).resolves.toMatchObject({ status: EventStatus.FINISHED });
    } finally { clock.mockRestore(); }
  });

  it('rejeita encerramento por outros perfis ou de outro organizador', async () => {
    const event = createEventDocument({ status: EventStatus.PUBLISHED });
    events.findById.mockResolvedValue(event);
    await expect(service.finish(eventId, { ...organizer, role: UserRole.ORG_ADMIN })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.finish(eventId, { ...organizer, id: 'outro' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(event.save).not.toHaveBeenCalled();
  });

  it.each([EventStatus.DRAFT, EventStatus.FINISHED, EventStatus.CANCELLED])('não encerra evento com status %s', async (status) => {
    const event = createEventDocument({ status });
    events.findById.mockResolvedValue(event);
    await expect(service.finish(eventId, organizer)).rejects.toBeInstanceOf(ConflictException);
    expect(event.save).not.toHaveBeenCalled();
  });

  it('não permite alterar controles de evento encerrado', async () => {
    const event = createEventDocument({ status: EventStatus.FINISHED });
    events.findById.mockResolvedValue(event);
    await expect(service.updateOperations(eventId, { checkinEnabled: true }, organizer)).rejects.toBeInstanceOf(ConflictException);
    expect(event.save).not.toHaveBeenCalled();
  });

  it.each([
    ['antes do início', '2026-12-10T19:00:00-03:00'],
    ['igual ao início', '2026-12-10T20:00:00-03:00'],
  ])('rejeita criação com término %s', async (_label, endsAt) => {
    await expect(service.create({ ...seatedEventDto, endsAt }, organizer.id)).rejects.toThrow('A data e hora de término devem ser posteriores');
    expect(events.create).not.toHaveBeenCalled();
  });

  it('aceita término posterior ao início no mesmo dia', async () => {
    events.create.mockResolvedValue({ id: eventId });
    await expect(service.create({ ...seatedEventDto, endsAt: '2026-12-10T21:00:00-03:00' }, organizer.id)).resolves.toEqual({ id: eventId });
  });

  it('valida atualizações parciais contra as datas já salvas', async () => {
    const event = createEventDocument({ startsAt: new Date('2026-12-10T23:00:00Z'), endsAt: new Date('2026-12-11T01:00:00Z') });
    events.findById.mockResolvedValue(event);
    await expect(service.update(eventId, { startsAt: '2026-12-11T02:00:00Z' }, organizer)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update(eventId, { endsAt: '2026-12-10T22:00:00Z' }, organizer)).rejects.toBeInstanceOf(BadRequestException);
    expect(event.save).not.toHaveBeenCalled();
  });

  it('cria evento sectored com capacidade independente por setor', async () => {
    const sectoredDto: CreateEventDto = {
      ...seatedEventDto,
      kind: EventKind.SECTORED,
      sectors: [
        { name: 'Pista', capacity: 100, priceCents: 5000 },
        { name: 'Camarote', capacity: 20, priceCents: 15000 },
      ],
    };
    const created = { id: eventId, ...sectoredDto, organizerId: organizer.id, status: EventStatus.DRAFT };
    events.create.mockResolvedValue(created);

    await expect(service.create(sectoredDto, organizer.id)).resolves.toBe(created);

    expect(events.create).toHaveBeenCalledWith({
      ...sectoredDto,
      organizerId: organizer.id,
      status: EventStatus.DRAFT,
    });
  });

  it('rejeita mapa seated cuja quantidade de assentos difere da capacidade', async () => {
    const invalidDto = {
      ...seatedEventDto,
      sectors: [{ ...seatedEventDto.sectors[0], capacity: 3 }],
    };

    await expect(service.create(invalidDto, organizer.id)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(events.create).not.toHaveBeenCalled();
  });

  it('rejeita códigos de assento duplicados no mesmo setor', async () => {
    const invalidDto = {
      ...seatedEventDto,
      sectors: [{
        ...seatedEventDto.sectors[0],
        seats: [{ code: 'A1' }, { code: ' a1 ' }],
      }],
    };

    await expect(service.create(invalidDto, organizer.id)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(events.create).not.toHaveBeenCalled();
  });

  it('persiste lotes e variações de preço junto ao setor', async () => {
    const dto: CreateEventDto = {
      ...seatedEventDto,
      kind: EventKind.SECTORED,
      sectors: [{
        name: 'Pista', capacity: 10, priceCents: 15000, seats: [],
        ticketBatches: [{
          name: 'Lote 1', totalQty: 10,
          variations: [{ name: 'Inteira', priceCents: 15000 }, { name: 'Meia-entrada', priceCents: 7500, maxQty: 4 }],
        }],
      }],
    };
    const created = { id: eventId, ...dto, organizerId: organizer.id, status: EventStatus.DRAFT };
    events.create.mockResolvedValue(created);

    await expect(service.create(dto, organizer.id)).resolves.toBe(created);
    expect(events.create).toHaveBeenCalledWith(expect.objectContaining({ sectors: dto.sectors }));
  });

  it('guarda a imagem no evento e devolve uma rota pública para exibição', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);
    const file: EventImageFile = { mimetype: 'image/png', size: 4, buffer: Buffer.from('png!') };

    await expect(service.uploadImage(eventId, file, organizer)).resolves.toEqual({ imageUrl: `/events/${eventId}/image` });

    expect(event).toMatchObject({ imageData: file.buffer, imageContentType: 'image/png' });
    expect(event.save).toHaveBeenCalled();
  });

  it('carrega do Mongo os bytes da imagem para a rota de exibição', async () => {
    const data = Buffer.from('png!');
    const select = jest.fn().mockResolvedValue({ imageData: data, imageContentType: 'image/png' });
    events.findById.mockReturnValue({ select });

    await expect(service.getImage(eventId)).resolves.toEqual({ data, contentType: 'image/png' });
    expect(select).toHaveBeenCalledWith('+imageData');
  });

  it('rejeita lotes que ultrapassam a capacidade do setor', async () => {
    const dto: CreateEventDto = {
      ...seatedEventDto,
      kind: EventKind.SECTORED,
      sectors: [{
        name: 'Pista', capacity: 2, priceCents: 15000, seats: [],
        ticketBatches: [{ name: 'Lote 1', totalQty: 3, variations: [{ name: 'Inteira', priceCents: 15000 }] }],
      }],
    };

    await expect(service.create(dto, organizer.id)).rejects.toBeInstanceOf(BadRequestException);
    expect(events.create).not.toHaveBeenCalled();
  });

  it('rejeita limites de variação acima da quantidade total do lote', async () => {
    const dto: CreateEventDto = {
      ...seatedEventDto,
      kind: EventKind.SECTORED,
      sectors: [{
        name: 'Pista', capacity: 10, priceCents: 15000, seats: [],
        ticketBatches: [{
          name: 'Lote 1', totalQty: 5,
          variations: [{ name: 'Inteira', priceCents: 15000, maxQty: 4 }, { name: 'Meia', priceCents: 7500, maxQty: 3 }],
        }],
      }],
    };

    await expect(service.create(dto, organizer.id)).rejects.toBeInstanceOf(BadRequestException);
    expect(events.create).not.toHaveBeenCalled();
  });

  it('edita dados básicos e preserva os campos existentes do local', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);

    await service.update(
      eventId,
      { title: 'Show Atualizado', venue: { name: 'Arena Nova', city: 'Belo Horizonte' } },
      organizer,
    );

    expect(event.set).toHaveBeenCalledWith({
      title: 'Show Atualizado',
      venue: { name: 'Arena Nova', city: 'Belo Horizonte' },
    });
    expect(event.save).toHaveBeenCalled();
  });

  it('atualiza todos os dados do rascunho, incluindo tipo, setores e bilheteria', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);
    const sectors = [{
      name: 'Plateia', capacity: 2, priceCents: 7500,
      seats: [{ code: 'B1' }, { code: 'B2' }],
      ticketBatches: [{ name: 'Lote promocional', totalQty: 2, variations: [{ name: 'Inteira', priceCents: 7500 }] }],
    }];
    const dto = {
      ...seatedEventDto,
      title: 'Show Atualizado',
      sectors,
    };

    await service.update(eventId, dto, organizer);

    expect(event.set).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Show Atualizado',
      kind: EventKind.SEATED,
      sectors,
    }));
    expect(event.save).toHaveBeenCalled();
  });

  it('impede alterar tipo ou setores de evento já publicado pelo endpoint completo', async () => {
    const event = createEventDocument({ status: EventStatus.PUBLISHED });
    events.findById.mockResolvedValue(event);

    await expect(service.update(eventId, { kind: EventKind.SECTORED }, organizer)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(event.set).not.toHaveBeenCalled();
  });

  it('impede edição por organizador que não é o dono', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);
    const anotherOrganizer = { ...organizer, id: 'organizer-2' };

    await expect(service.update(eventId, { title: 'Alteração indevida' }, anotherOrganizer)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(event.set).not.toHaveBeenCalled();
  });

  it('substitui setores e assentos enquanto o evento está em rascunho', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);
    const sectors = [
      {
        name: 'Pista',
        capacity: 1,
        priceCents: 6000,
        seats: [{ code: 'B1', accessible: true }],
      },
    ];

    await service.replaceSectors(eventId, { sectors }, organizer);

    expect(event.set).toHaveBeenCalledWith('sectors', sectors);
    expect(event.save).toHaveBeenCalled();
  });

  it('bloqueia alteração de setores depois da publicação', async () => {
    const event = createEventDocument({ status: EventStatus.PUBLISHED });
    events.findById.mockResolvedValue(event);

    await expect(service.replaceSectors(eventId, { sectors: seatedEventDto.sectors }, organizer)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(event.set).not.toHaveBeenCalled();
  });

  it('publica o evento e envia o estoque para o inventory-service', async () => {
    const event = createEventDocument();
    events.findById.mockResolvedValue(event);

    await service.publish(eventId, organizer);

    expect(event.status).toBe(EventStatus.PUBLISHED);
    expect(event.save).toHaveBeenCalled();
    expect(inventoryQueue.emit).toHaveBeenCalledWith(EVENTS.EVENT_PUBLISHED, {
      eventId,
      kind: EventKind.SEATED,
      sectors: [{ sectorId: undefined, capacity: 2, seatCodes: ['A1', 'A2'], blockedSeatCodes: [] }],
    });
  });

  it('filtra eventos encerrados e passados na listagem pública (listPublished)', async () => {
    const items = [{ id: eventId, title: 'Festival Futuro' }];
    const chain = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue(items),
    };
    events.find.mockReturnValue(chain);
    events.countDocuments.mockResolvedValue(1);

    const result = await service.listPublished({
      page: 1,
      limit: 20,
      from: '2026-12-01T00:00:00.000Z',
    });

    expect(result).toEqual({ items, total: 1, page: 1, limit: 20 });
    const expectedFilter = {
      status: EventStatus.PUBLISHED,
      $or: [
        { endsAt: { $gte: expect.any(Date) } },
        { endsAt: null, startsAt: { $gte: expect.any(Date) } },
      ],
      startsAt: { $gte: new Date('2026-12-01T00:00:00.000Z') },
    };
    expect(events.find).toHaveBeenCalledWith(expectedFilter);
    expect(events.countDocuments).toHaveBeenCalledWith(expectedFilter);
  });
});
