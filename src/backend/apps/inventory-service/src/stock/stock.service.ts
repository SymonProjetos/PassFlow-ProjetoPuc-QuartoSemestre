import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventPublishedEvent, isDuplicateKeyError } from '@passflow/common';
import { Model } from 'mongoose';
import { SeatHold, SeatHoldStatus, SectorStock } from './stock.schemas';

export interface StockItem {
  sectorId: string;
  seatId: string | null;
  quantity: number;
}

@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);

  constructor(
    @InjectModel(SectorStock.name) private readonly sectors: Model<SectorStock>,
    @InjectModel(SeatHold.name) private readonly seats: Model<SeatHold>,
  ) {}

  /** Cria o estoque quando o catálogo publica o evento. Idempotente (upsert). */
  async createForEvent(event: EventPublishedEvent): Promise<void> {
    if (!event.sectors.length) return;
    await this.sectors.bulkWrite(
      event.sectors.map((s) => ({
        updateOne: {
          filter: { eventId: event.eventId, sectorId: s.sectorId },
          update: { $setOnInsert: { capacity: s.capacity, kind: event.kind, seatCodes: s.seatCodes, blockedSeatCodes: s.blockedSeatCodes ?? [], reserved: 0, sold: 0 } },
          upsert: true,
        },
      })),
    );
    this.logger.log(`Estoque criado para o evento ${event.eventId}`);
  }

  /** Disponibilidade em tempo real por setor e assentos ocupados (RF-108, RNF-203). */
  async availability(eventId: string) {
    const [sectors, takenSeats] = await Promise.all([
      this.sectors.find({ eventId }),
      this.seats.find({ eventId }).select('sectorId seatCode -_id'),
    ]);
    return {
      eventId,
      sectors: sectors.map((s) => ({
        sectorId: s.sectorId,
        capacity: s.capacity,
        available: Math.max(0, s.capacity - (s.blockedSeatCodes?.length ?? 0) - s.reserved - s.sold),
      })),
      takenSeats: [
        ...sectors.flatMap((s) => (s.blockedSeatCodes ?? []).map((seatCode) => ({ sectorId: s.sectorId, seatCode }))),
        ...takenSeats.map((s) => ({ sectorId: s.sectorId, seatCode: s.seatCode })),
      ],
    };
  }

  /** Reserva uma vaga com atualização atômica ou ocupa um assento único. */
  async reserve(eventId: string, reservationId: string, item: StockItem): Promise<void> {
    const result = await this.sectors.updateOne(
      {
        eventId,
        sectorId: item.sectorId,
        ...(item.seatId
          ? { kind: 'seated', seatCodes: item.seatId, blockedSeatCodes: { $ne: item.seatId } }
          : { kind: { $ne: 'seated' } }),
        $expr: {
          $lte: [{ $add: ['$reserved', '$sold', item.quantity, { $size: { $ifNull: ['$blockedSeatCodes', []] } }] }, '$capacity'],
        },
      },
      { $inc: { reserved: item.quantity } },
    );
    if (result.modifiedCount === 0) {
      throw new ConflictException('Não há vagas disponíveis nesse setor');
    }

    if (item.seatId) {
      try {
        await this.seats.create({
          eventId,
          sectorId: item.sectorId,
          seatCode: item.seatId,
          reservationId,
          status: SeatHoldStatus.HELD,
        });
      } catch (error) {
        await this.sectors.updateOne(
          { eventId, sectorId: item.sectorId, reserved: { $gte: item.quantity } },
          { $inc: { reserved: -item.quantity } },
        );
        if (isDuplicateKeyError(error)) {
          throw new ConflictException('Assento indisponível');
        }
        throw error;
      }
      return;
    }
  }

  /** Pagamento confirmado: reserved → sold. Chamar só após a transição PENDING → CONFIRMED. */
  async commit(eventId: string, reservationId: string, items: StockItem[]): Promise<void> {
    for (const item of items) {
      await this.sectors.updateOne(
        { eventId, sectorId: item.sectorId },
        { $inc: { reserved: -item.quantity, sold: item.quantity } },
      );
    }
    await this.seats.updateMany({ reservationId }, { status: SeatHoldStatus.SOLD });
  }

  /** Reserva cancelada/expirada: devolve as vagas e libera os assentos. */
  async release(eventId: string, reservationId: string, items: StockItem[]): Promise<void> {
    for (const item of items) {
      await this.sectors.updateOne(
        { eventId, sectorId: item.sectorId, reserved: { $gte: item.quantity } },
        { $inc: { reserved: -item.quantity } },
      );
    }
    await this.seats.deleteMany({ reservationId, status: SeatHoldStatus.HELD });
  }
}
