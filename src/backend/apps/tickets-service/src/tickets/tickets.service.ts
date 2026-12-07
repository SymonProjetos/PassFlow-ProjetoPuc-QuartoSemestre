import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  AuthUser,
  EVENTS,
  EventDateShape,
  isEventExpired,
  OrderPaidEvent,
  QUEUES,
  UserRole,
} from '@passflow/common';
import { ClientProxy } from '@nestjs/microservices';
import { randomBytes } from 'crypto';
import { Model } from 'mongoose';
import { TransferTicketDto } from './dto/transfer-ticket.dto';
import { Ticket, TicketDocument } from './ticket.schema';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { TicketStatus } from './ticket.schema';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    @InjectModel(Ticket.name) private readonly tickets: Model<Ticket>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject(QUEUES.NOTIFICATIONS) private readonly notificationsClient: ClientProxy,
  ) {}

  /** Emite 1 ingresso por unidade comprada. Idempotente via issueKey (upsert). */
  async issueForOrder(event: OrderPaidEvent): Promise<void> {
    const ops = event.items.flatMap((item, itemIndex) =>
      Array.from({ length: item.quantity }, (_, n) => ({
        updateOne: {
          filter: { issueKey: `${event.orderId}:${itemIndex}:${n}` },
          update: {
            $setOnInsert: {
              code: randomBytes(16).toString('hex'),
              orderId: event.orderId,
              userId: event.userId,
              eventId: item.eventId,
              sectorId: item.sectorId,
              seatId: item.seatId,
            },
          },
          upsert: true,
        },
      })),
    );
    const result = await this.tickets.bulkWrite(ops);
    this.logger.log(`Pedido ${event.orderId}: ${result.upsertedCount} ingresso(s) emitido(s)`);
  }

  /** Carteira digital (RF-113) com filtro opcional de escopo (`active` / `past`). */
  async listByUser(userId: string, scope?: 'all' | 'active' | 'past') {
    const query = this.tickets.find({ userId }).sort({ createdAt: -1 });
    if (!scope || scope === 'all') {
      return query;
    }

    const tickets = await query;
    if (tickets.length === 0) return [];

    const catalogUrl = this.configService
      .get<string>('CATALOG_SERVICE_URL', 'http://localhost:3002')
      .replace(/\/$/, '');
    const uniqueEventIds = [...new Set(tickets.map((t) => t.eventId).filter(Boolean))];
    const entries = await Promise.all(
      uniqueEventIds.map(async (eventId) => {
        try {
          const response = await lastValueFrom(
            this.httpService.get<EventDateShape>(
              `${catalogUrl}/api/v1/events/${encodeURIComponent(eventId)}`,
            ),
          );
          return [eventId, response.data] as const;
        } catch {
          return [eventId, null] as const;
        }
      }),
    );
    const eventsById = new Map<string, EventDateShape | null>(entries);
    const now = Date.now();

    return tickets.filter((ticket) => {
      const event = eventsById.get(ticket.eventId) ?? null;
      const isActive = ticket.status === TicketStatus.VALID && !isEventExpired(event, now);
      return scope === 'active' ? isActive : !isActive;
    });
  }

  /** Detalhe do ingresso com o `code` que vira QR no app (RF-114). */
  async findOne(id: string, user: AuthUser): Promise<TicketDocument> {
    const ticket = await this.tickets.findById(id);
    if (!ticket) throw new NotFoundException('Ingresso não encontrado');
    if (ticket.userId !== user.id && user.role !== UserRole.ADMIN) throw new ForbiddenException();
    return ticket;
  }

  //RF-115: Transferir ingresso para outro usuário cadastrado.

  async transfer(id: string, dto: TransferTicketDto, user: AuthUser): Promise<TicketDocument> {
    const ticket = await this.findOne(id, user);

    if (ticket.status !== TicketStatus.VALID) {
      throw new ForbiddenException(
        `Não é possível transferir um ingresso com status: ${ticket.status}`,
      );
    }

    if (ticket.eventId) {
      const catalogUrl = this.configService
        .get<string>('CATALOG_SERVICE_URL', 'http://localhost:3002')
        .replace(/\/$/, '');
      let eventData: EventDateShape;
      try {
        const eventResponse = await lastValueFrom(
          this.httpService.get<EventDateShape>(
            `${catalogUrl}/api/v1/events/${encodeURIComponent(ticket.eventId)}`,
          ),
        );
        eventData = eventResponse.data;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        if (error.response?.status === 404) {
          throw new ForbiddenException('Evento do ingresso indisponível para transferência.');
        }
        this.logger.error(`Erro ao validar evento para transferência: ${error.message}`);
        throw new ServiceUnavailableException('Não foi possível validar o horário do evento.');
      }

      if (isEventExpired(eventData)) {
        throw new ForbiddenException(
          'Não é possível transferir um ingresso de um evento já encerrado.',
        );
      }
    }

    const identityUrl = this.configService.get<string>(
      'IDENTITY_SERVICE_URL',
      'http://localhost:3001',
    );
    let recipient;
    try {
      const response = await lastValueFrom(
        this.httpService.get(`${identityUrl}/api/v1/users/by-email/${dto.recipientEmail}`),
      );
      recipient = response.data;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new NotFoundException(
          'Destinatário não encontrado (certifique-se de que o e-mail possui cadastro).',
        );
      }
      this.logger.error(`Erro ao buscar destinatário: ${error.message}`);
      throw new ForbiddenException('Erro ao validar o destinatário.');
    }

    if (recipient.id === user.id) {
      throw new ForbiddenException('Você não pode transferir um ingresso para si mesmo.');
    }

    const newCode = randomBytes(16).toString('hex');

    const updatedTicket = await this.tickets.findOneAndUpdate(
      { _id: id, userId: user.id },
      {
        $set: {
          userId: recipient.id,
          code: newCode,
        },
      },
      { new: true },
    );
    if (!updatedTicket) {
      throw new NotFoundException('Erro ao transferir o ingresso.');
    }
    this.logger.log(`Ingresso ${id} transferido de ${user.id} para ${recipient.id}`);

    this.notificationsClient.emit(EVENTS.TICKET_TRANSFERRED, {
      ticketId: id,
      senderEmail: user.email,
      recipientEmail: dto.recipientEmail,
    });

    return updatedTicket;
  }

  /** RF-116: Cancela todos os ingressos de um pedido que foi estornado */
  async cancelByOrder(orderId: string): Promise<void> {
    const result = await this.tickets.updateMany(
      { orderId: orderId },
      { $set: { status: TicketStatus.CANCELLED } },
    );

    this.logger.log(`Foram cancelados ${result.modifiedCount} ingressos do pedido ${orderId}`);
  }

  async canRefundOrder(orderId: string): Promise<{ canRefund: boolean }> {
    const usedTicket = await this.tickets.findOne({
      orderId: orderId,
      status: TicketStatus.USED,
    });

    return { canRefund: !usedTicket };
  }
}
