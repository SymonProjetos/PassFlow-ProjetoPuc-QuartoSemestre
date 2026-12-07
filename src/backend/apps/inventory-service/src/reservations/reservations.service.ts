import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  AuthUser,
  EventOperationsClient,
  EVENTS,
  publishEvent,
  QUEUES,
  ReservationExpiredEvent,
  UserRole,
} from '@passflow/common';
import { Model } from 'mongoose';
import { StockItem, StockService } from '../stock/stock.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { Reservation, ReservationDocument, ReservationStatus } from './reservation.schema';

const MINIMUM_RESERVATION_TTL_SECONDS = 2100;
const configuredTtlSeconds = Number.parseInt(
  process.env.RESERVATION_TTL_SECONDS ?? String(MINIMUM_RESERVATION_TTL_SECONDS),
  10,
);
const reservationTtlSeconds =
  Number.isInteger(configuredTtlSeconds) && configuredTtlSeconds > 0
    ? Math.max(configuredTtlSeconds, MINIMUM_RESERVATION_TTL_SECONDS)
    : MINIMUM_RESERVATION_TTL_SECONDS;

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(
    @InjectModel(Reservation.name) private readonly reservations: Model<Reservation>,
    private readonly stockService: StockService,
    private readonly eventOperations: EventOperationsClient,
    @Inject(QUEUES.ORDERS) private readonly ordersQueue: ClientProxy,
  ) {}

  /**
   * TODO(RF-109 / RNF-202): criar a reserva temporária.
   *
   * Sugestão (MongoDB, sem transação):
   *  1. Criar a Reservation PENDING com expiresAt = agora + RESERVATION_TTL_SECONDS.
   *  2. Para cada item de SETOR: updateOne condicional atômico no SectorStock
   *     (exemplo no comentário de stock.schemas.ts). modifiedCount === 0 → esgotado.
   *  3. Para cada ASSENTO: SeatHold.create({ eventId, sectorId, seatCode, reservationId }).
   *     Erro de chave duplicada (isDuplicateKeyError) → assento já ocupado.
   *  4. Se qualquer passo falhar: stockService.release(...) do que já foi reservado,
   *     marcar a Reservation como RELEASED e lançar ConflictException.
   *  Idéia de teste: 2 chamadas em paralelo (Promise.all) para a última vaga → só 1 passa.
   */
  async create(dto: CreateReservationDto, user: AuthUser): Promise<ReservationDocument> {
    if (dto.items.some((item) => item.seatId && item.quantity !== 1)) {
      throw new BadRequestException('Cada assento deve ser reservado individualmente');
    }

    await this.eventOperations.assertEnabled(dto.eventId, 'salesEnabled');

    const expiresAt = new Date(Date.now() + reservationTtlSeconds * 1000);
    const reservation = await this.reservations.create({
      userId: user.id,
      eventId: dto.eventId,
      status: ReservationStatus.PENDING,
      expiresAt,
      items: dto.items.map(({ sectorId, seatId, quantity }) => ({
        sectorId,
        seatId: seatId ?? null,
        quantity,
      })),
    });
    const reservedItems: StockItem[] = [];

    try {
      for (const item of reservation.items) {
        const stockItem = {
          sectorId: item.sectorId,
          seatId: item.seatId,
          quantity: item.quantity,
        };
        await this.stockService.reserve(dto.eventId, reservation.id, stockItem);
        reservedItems.push(stockItem);
      }
      return reservation;
    } catch (error) {
      await this.reservations.updateOne(
        { _id: reservation.id, status: ReservationStatus.PENDING },
        { status: ReservationStatus.RELEASED },
      );
      try {
        await this.stockService.release(dto.eventId, reservation.id, reservedItems);
      } catch (cleanupError) {
        this.logger.error(
          `Falha ao desfazer a reserva ${reservation.id}`,
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }
      throw error;
    }
  }

  async findOne(id: string, user: AuthUser): Promise<ReservationDocument> {
    const reservation = await this.reservations.findById(id);
    if (!reservation) throw new NotFoundException('Reserva não encontrada');
    if (reservation.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException();
    }
    return reservation;
  }

  /** Cliente desiste antes de pagar. */
  async cancel(id: string, user: AuthUser): Promise<void> {
    await this.findOne(id, user);
    await this.transition(id, ReservationStatus.RELEASED);
  }

  /** Consumidor de order.paid. Idempotente: só a primeira mensagem move o estoque. */
  confirm(id: string): Promise<boolean> {
    return this.transition(id, ReservationStatus.CONFIRMED);
  }

  /** Consumidor de order.cancelled. Idempotente. */
  release(id: string): Promise<boolean> {
    return this.transition(id, ReservationStatus.RELEASED);
  }

  /**
   * RF-110: expira reservas não pagas e avisa o orders-service.
   * Roda em todas as instâncias; a transição condicional (status: PENDING) garante
   * que cada reserva seja expirada uma única vez.
   */
  @Cron(CronExpression.EVERY_30_SECONDS)
  async expireOverdue(): Promise<void> {
    const overdue = await this.reservations
      .find({ status: ReservationStatus.PENDING, expiresAt: { $lt: new Date() } })
      .select('_id')
      .limit(500);

    for (const { id } of overdue) {
      if (await this.transition(id, ReservationStatus.EXPIRED)) {
        await publishEvent<ReservationExpiredEvent>(this.ordersQueue, EVENTS.RESERVATION_EXPIRED, {
          reservationId: id,
          expiredAt: new Date().toISOString(),
        });
      }
    }
    if (overdue.length) this.logger.log(`${overdue.length} reserva(s) vencida(s) processada(s)`);
  }

  /**
   * PENDING → novo status, de forma atômica. Retorna false se a reserva já tinha
   * saído de PENDING (mensagem repetida, outra instância, etc.).
   */
  private async transition(id: string, status: ReservationStatus): Promise<boolean> {
    const reservation = await this.reservations.findOneAndUpdate(
      { _id: id, status: ReservationStatus.PENDING },
      { status },
      { new: true },
    );
    if (!reservation) return false;

    if (status === ReservationStatus.CONFIRMED) {
      await this.stockService.commit(reservation.eventId, reservation.id, reservation.items);
    } else {
      await this.stockService.release(reservation.eventId, reservation.id, reservation.items);
    }
    return true;
  }
}
