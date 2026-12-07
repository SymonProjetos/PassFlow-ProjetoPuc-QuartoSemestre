import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { defaultJson } from '@passflow/common';
import { HydratedDocument } from 'mongoose';

export enum ReservationStatus {
  /** aguardando pagamento — segura o lugar até expiresAt (RF-109) */
  PENDING = 'pending',
  /** pagamento confirmado (evento order.paid) */
  CONFIRMED = 'confirmed',
  /** cancelada pelo cliente ou por order.cancelled */
  RELEASED = 'released',
  /** não paga dentro do prazo (RF-110) */
  EXPIRED = 'expired',
}

@Schema({ _id: false })
export class ReservationItem {
  @Prop({ required: true }) sectorId: string;
  /** código do assento — só em eventos com lugar marcado (quantity = 1) */
  @Prop({ type: String, default: null }) seatId: string | null;
  @Prop({ required: true, min: 1 }) quantity: number;
}

@Schema({ timestamps: true, collection: 'reservations', toJSON: defaultJson })
export class Reservation {
  id: string;
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true }) eventId: string;
  @Prop({
    type: String,
    required: true,
    enum: ReservationStatus,
    default: ReservationStatus.PENDING,
  })
  status: ReservationStatus;
  @Prop({ required: true }) expiresAt: Date;
  @Prop({ type: [SchemaFactory.createForClass(ReservationItem)], default: [] })
  items: ReservationItem[];
}

export type ReservationDocument = HydratedDocument<Reservation>;
export const ReservationSchema = SchemaFactory.createForClass(Reservation);
ReservationSchema.index({ status: 1, expiresAt: 1 });
