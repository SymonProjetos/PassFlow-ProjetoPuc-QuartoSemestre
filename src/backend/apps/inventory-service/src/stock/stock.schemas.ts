import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { defaultJson } from '@passflow/common';
import { HydratedDocument } from 'mongoose';

/**
 * Estoque de um setor. É a "fonte da verdade" contra overbooking (RNF-202).
 * Toda alteração é feita com UM comando atômico condicional, por exemplo:
 *
 *   updateOne(
 *     { eventId, sectorId, $expr: { $lte: [{ $add: ['$reserved', '$sold', qty] }, '$capacity'] } },
 *     { $inc: { reserved: qty } },
 *   )  → modifiedCount === 0 significa "esgotado"
 *
 * Como o MongoDB aplica cada updateOne de forma atômica no documento, duas
 * instâncias do serviço nunca vendem a mesma vaga — sem precisar de transação.
 */
@Schema({ timestamps: true, collection: 'sector_stock', toJSON: defaultJson })
export class SectorStock {
  id: string;
  @Prop({ required: true }) eventId: string;
  @Prop({ required: true }) sectorId: string;
  @Prop({ required: true, min: 0 }) capacity: number;
  @Prop({ type: String, enum: ['seated', 'sectored'], default: 'sectored' }) kind: string;
  @Prop({ type: [String], default: [] }) seatCodes: string[];
  @Prop({ type: [String], default: [] }) blockedSeatCodes: string[];
  /** vagas presas em reservas PENDING */
  @Prop({ default: 0, min: 0 }) reserved: number;
  /** vagas com pagamento confirmado */
  @Prop({ default: 0, min: 0 }) sold: number;
}
export type SectorStockDocument = HydratedDocument<SectorStock>;
export const SectorStockSchema = SchemaFactory.createForClass(SectorStock);
SectorStockSchema.index({ eventId: 1, sectorId: 1 }, { unique: true });

export enum SeatHoldStatus {
  HELD = 'held',
  SOLD = 'sold',
}

/**
 * Um documento por assento ocupado (lugar marcado). O índice único
 * (eventId, seatCode) garante que o mesmo assento não entra em duas reservas:
 * o segundo insert falha com erro de chave duplicada (código 11000).
 * Liberar o assento = apagar o documento.
 */
@Schema({ timestamps: true, collection: 'seat_holds', toJSON: defaultJson })
export class SeatHold {
  id: string;
  @Prop({ required: true }) eventId: string;
  @Prop({ required: true }) sectorId: string;
  @Prop({ required: true }) seatCode: string;
  @Prop({ required: true, index: true }) reservationId: string;
  @Prop({ type: String, required: true, enum: SeatHoldStatus, default: SeatHoldStatus.HELD })
  status: SeatHoldStatus;
}
export const SeatHoldSchema = SchemaFactory.createForClass(SeatHold);
SeatHoldSchema.index({ eventId: 1, seatCode: 1 }, { unique: true });
