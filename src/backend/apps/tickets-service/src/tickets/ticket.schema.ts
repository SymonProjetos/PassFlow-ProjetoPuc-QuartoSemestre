import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { defaultJson } from '@passflow/common';
import { HydratedDocument } from 'mongoose';

export enum TicketStatus {
  VALID = 'valid',
  USED = 'used',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true, collection: 'tickets', toJSON: defaultJson })
export class Ticket {
  id: string;

  /** conteúdo do QR code — aleatório e imprevisível (RF-114) */
  @Prop({ required: true, unique: true }) code: string;

  /**
   * Chave de idempotência da emissão: `${orderId}:${itemIndex}:${n}`.
   * Se o evento order.paid chegar duas vezes, o upsert não cria ingresso repetido.
   */
  @Prop({ required: true, unique: true }) issueKey: string;

  @Prop({ required: true, index: true }) orderId: string;
  /** dono atual (muda na transferência — RF-115) */
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) eventId: string;
  @Prop({ required: true }) sectorId: string;
  @Prop({ type: String, default: null }) seatId: string | null;

  @Prop({ type: String, required: true, enum: TicketStatus, default: TicketStatus.VALID })
  status: TicketStatus;

  @Prop({ type: Date, default: null }) usedAt: Date | null;
  /** id do operador de portaria que validou */
  @Prop({ type: String, default: null }) validatedBy: string | null;

  createdAt: Date;
}

export type TicketDocument = HydratedDocument<Ticket>;
export const TicketSchema = SchemaFactory.createForClass(Ticket);
