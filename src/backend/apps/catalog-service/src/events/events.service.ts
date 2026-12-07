import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import {
  AuthUser,
  EVENTS,
  EventPublishedEvent,
  getStartOfTodaySaoPaulo,
  publishEvent,
  QUEUES,
  UserRole,
} from '@passflow/common';
import { FilterQuery, isValidObjectId, Model } from 'mongoose';
import { CreateEventDto, SectorDto } from './dto/create-event.dto';
import { ListEventsQuery } from './dto/list-events.query';
import { ReplaceSectorsDto, UpdateEventDto } from './dto/update-event.dto';
import { UpdateOperationsDto } from './dto/update-operations.dto';
import { Event, EventDocument, EventKind, EventStatus } from './event.schema';

export interface EventImageFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name) private readonly events: Model<Event>,
    @Inject(QUEUES.INVENTORY) private readonly inventoryQueue: ClientProxy,
  ) {}

  /** Catálogo público com busca e filtros (oculta eventos encerrados/passados). */
  async listPublished(query: ListEventsQuery) {
    const now = new Date();
    const startOfToday = getStartOfTodaySaoPaulo(now.getTime());
    const filter: FilterQuery<Event> = {
      status: EventStatus.PUBLISHED,
      $or: [
        { endsAt: { $gte: now } },
        { endsAt: null, startsAt: { $gte: startOfToday } },
      ],
    };
    if (query.q) filter.$text = { $search: query.q };
    if (query.category) filter.category = query.category;
    if (query.city) filter['venue.city'] = query.city;

    if (query.from || query.to) {
      filter.startsAt = {};
      if (query.from) filter.startsAt.$gte = new Date(query.from as string);
      if (query.to) filter.startsAt.$lte = new Date(query.to as string);
    }

    const [items, total] = await Promise.all([
      this.events
        .find(filter)
        .select('-sectors.seats') 
        .sort({ startsAt: 1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit),
      this.events.countDocuments(filter),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  /** Detalhe do evento com setores e assentos */
  async findById(id: string): Promise<EventDocument> {
    const event = isValidObjectId(id) ? await this.events.findById(id) : null;
    if (!event) throw new NotFoundException('Evento não encontrado');
    return event;
  }

  async uploadImage(id: string, file: EventImageFile, user: AuthUser) {
    if (!file) throw new BadRequestException('Selecione uma imagem JPEG, PNG ou WebP de até 2 MB.');
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype) || file.size > 2 * 1024 * 1024) {
      throw new BadRequestException('A imagem deve ser JPEG, PNG ou WebP e ter no máximo 2 MB.');
    }

    const event = await this.findOwned(id, user);
    if (event.status !== EventStatus.DRAFT) {
      throw new ConflictException('A imagem só pode ser alterada enquanto o evento estiver em rascunho');
    }

    event.imageData = file.buffer;
    event.imageContentType = file.mimetype;
    event.imageUrl = `/events/${id}/image`;
    await event.save();
    return { imageUrl: event.imageUrl };
  }

  async getImage(id: string): Promise<{ data: Buffer; contentType: string }> {
    const event = await this.events.findById(id).select('+imageData');
    if (!event?.imageData || !event.imageContentType) {
      throw new NotFoundException('Imagem do evento não encontrada');
    }
    return { data: event.imageData, contentType: event.imageContentType };
  }

  listByOrganizer(organizerId: string) {
    return this.events.find({ organizerId }).select('-sectors.seats').sort({ startsAt: -1 });
  }

  async updateOperations(id: string, dto: UpdateOperationsDto, user: AuthUser): Promise<EventDocument> {
    const ownerId = user.role === UserRole.ORGANIZER ? user.id : user.role === UserRole.ORG_ADMIN ? user.organizerId : null;
    if (!ownerId) throw new ForbiddenException('Perfil sem permissão para alterar controles');
    const event = await this.findById(id);
    if (event.organizerId !== ownerId) throw new ForbiddenException('Evento de outro organizador');
    if (event.status === EventStatus.FINISHED || event.status === EventStatus.CANCELLED) throw new ConflictException('Não é possível alterar os controles de um evento encerrado ou cancelado');
    if (dto.salesEnabled === undefined && dto.checkinEnabled === undefined) throw new BadRequestException('Informe ao menos um controle');
    if (dto.salesEnabled !== undefined) event.salesEnabled = dto.salesEnabled;
    if (dto.checkinEnabled !== undefined) event.checkinEnabled = dto.checkinEnabled;
    await event.save();
    return event;
  }

  /** Cadastro de evento pelo organizador  */
  async create(dto: CreateEventDto, organizerId: string) {
    this.assertEventDates(dto.startsAt, dto.endsAt);
    this.assertSectorsMatchKind(dto.kind, dto.sectors);
    this.assertTicketBatches(dto.sectors);
    return this.events.create({ ...dto, organizerId, status: EventStatus.DRAFT });
  }

  /** Editar dados básicos do evento (RF-104). Só o dono ou ADMIN. */
  async update(id: string, dto: UpdateEventDto, user: AuthUser): Promise<EventDocument> {
    const event = await this.findOwned(id, user);
    if (event.status === EventStatus.CANCELLED) {
      throw new ConflictException('Não é possível editar um evento cancelado');
    }
    if (dto.startsAt !== undefined || dto.endsAt !== undefined) {
      this.assertEventDates(dto.startsAt ?? event.startsAt, dto.endsAt === undefined ? event.endsAt : dto.endsAt);
    }
    if (event.status !== EventStatus.DRAFT && (dto.kind !== undefined || dto.sectors !== undefined)) {
      throw new ConflictException('A estrutura e os setores só podem ser alterados enquanto o evento estiver em rascunho');
    }
    if (dto.kind !== undefined || dto.sectors !== undefined) {
      const nextKind = dto.kind ?? event.kind;
      const nextSectors = dto.sectors ?? event.sectors as unknown as SectorDto[];
      this.assertSectorsMatchKind(nextKind, nextSectors);
      this.assertTicketBatches(nextSectors);
    }
    const patch: UpdateEventDto = { ...dto };
    if (dto.venue) {
      patch.venue = { ...event.venue, ...dto.venue };
    }
    event.set(patch);
    await event.save();
    return event;
  }

  private assertEventDates(start: string | Date, end?: string | Date | null) {
    if (end == null) return;
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) {
      throw new BadRequestException('A data e hora de término devem ser posteriores ao início do evento.');
    }
  }

  /**
   * Substitui setores/capacidade (RF-105) e mapa de assentos (RF-106).
   * Permitido apenas em DRAFT — após publicado o estoque já existe no inventory.
   */
  async replaceSectors(
    id: string,
    dto: ReplaceSectorsDto,
    user: AuthUser,
  ): Promise<EventDocument> {
    const event = await this.findOwned(id, user);
    if (event.status !== EventStatus.DRAFT) {
      throw new ConflictException(
        'Não é possível alterar setores de um evento publicado ou cancelado. Cancele a publicação primeiro para reabrir como rascunho.',
      );
    }
    this.assertSectorsMatchKind(event.kind, dto.sectors);
    this.assertTicketBatches(dto.sectors);
    event.set('sectors', dto.sectors);
    await event.save();
    return event;
  }

  /** DRAFT → PUBLISHED e avisa o inventory para criar o estoque de cada setor/assento. */
  async publish(id: string, user: AuthUser): Promise<EventDocument> {
    const event = await this.findOwned(id, user);
    if (event.status !== EventStatus.DRAFT) {
      throw new ConflictException('Apenas eventos em rascunho podem ser publicados');
    }
    event.status = EventStatus.PUBLISHED;
    await event.save();

    await publishEvent<EventPublishedEvent>(this.inventoryQueue, EVENTS.EVENT_PUBLISHED, {
      eventId: event.id,
      kind: event.kind,
      sectors: event.sectors.map((s) => ({
        sectorId: s.id,
        capacity: s.capacity,
        seatCodes: s.seats.map((seat) => seat.code),
        blockedSeatCodes: s.seats.filter((seat) => seat.available === false).map((seat) => seat.code),
      })),
    });
    return event;
  }

  /** PUBLISHED → FINISHED; apenas o organizador proprietário pode encerrar. */
  async finish(id: string, user: AuthUser): Promise<EventDocument> {
    if (user.role !== UserRole.ORGANIZER) throw new ForbiddenException('Apenas o organizador pode encerrar o evento');
    const event = await this.findOwned(id, user);
    if (event.status !== EventStatus.PUBLISHED) {
      throw new ConflictException('Apenas eventos publicados podem ser encerrados');
    }
    const startsAt = event.startsAt && new Date(event.startsAt).getTime();
    if (!startsAt || !Number.isFinite(startsAt) || startsAt > Date.now()) {
      throw new ConflictException('O evento só pode ser encerrado após seu início');
    }
    event.status = EventStatus.FINISHED;
    event.salesEnabled = false;
    event.checkinEnabled = false;
    await event.save();
    return event;
  }

  /** Marca o evento como CANCELLED. Disponível em DRAFT ou PUBLISHED. */
  async cancel(id: string, user: AuthUser): Promise<EventDocument> {
    const event = await this.findOwned(id, user);
    if (event.status === EventStatus.CANCELLED) {
      throw new ConflictException('Evento já está cancelado');
    }
    if (event.status === EventStatus.FINISHED) {
      throw new ConflictException('Não é possível cancelar um evento já finalizado');
    }
    event.status = EventStatus.CANCELLED;
    await event.save();
    return event;
  }

  private async findOwned(id: string, user: AuthUser): Promise<EventDocument> {
    const event = await this.findById(id);
    if (event.organizerId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Evento de outro organizador');
    }
    return event;
  }

  private assertSectorsMatchKind(kind: EventKind, sectors: SectorDto[]) {
    if (kind !== EventKind.SEATED) return;
    const allCodes = new Set<string>();
    for (const sector of sectors) {
      if (!sector.seats?.length || sector.seats.length !== sector.capacity) {
        throw new BadRequestException(
          `Setor "${sector.name}": em evento com lugar marcado, a lista de assentos deve ter exatamente "capacity" itens`,
        );
      }
      const seatCodes = sector.seats.map(({ code }) => code.trim().toLocaleUpperCase());
      if (new Set(seatCodes).size !== seatCodes.length) {
        throw new BadRequestException(
          `Setor "${sector.name}": cada assento precisa ter um código único`,
        );
      }
      if (seatCodes.some((code) => allCodes.has(code))) {
        throw new BadRequestException('Os códigos dos assentos devem ser únicos no evento');
      }
      seatCodes.forEach((code) => allCodes.add(code));
    }
  }

  private assertTicketBatches(sectors: SectorDto[]) {
    for (const sector of sectors) {
      const batches = sector.ticketBatches ?? [];
      const allocated = batches.reduce((total, batch) => total + batch.totalQty, 0);
      if (allocated > sector.capacity) {
        throw new BadRequestException(
          `Setor "${sector.name}": a quantidade dos lotes não pode ultrapassar a capacidade do setor`,
        );
      }
      for (const batch of batches) {
        const variationLimits = batch.variations.reduce((total, variation) => total + (variation.maxQty ?? 0), 0);
        if (variationLimits > batch.totalQty) {
          throw new BadRequestException(
            `Lote "${batch.name}": a soma das quantidades máximas das variações não pode ultrapassar o total do lote`,
          );
        }
      }
    }
  }
}
