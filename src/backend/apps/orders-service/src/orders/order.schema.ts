import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { defaultJson } from '@passflow/common';
import { HydratedDocument } from 'mongoose';

export enum OrderStatus {
  PENDING_PAYMENT = 'pending_payment',
  PAID = 'paid',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

@Schema({ _id: false })
export class OrderItem {
  @Prop({ required: true }) eventId: string;
  @Prop({ required: true }) sectorId: string;
  @Prop({ type: String, default: null }) seatId: string | null;
  @Prop({ required: true, min: 1 }) quantity: number;
  /** preço unitário congelado no momento da compra (centavos) */
  @Prop({ required: true, min: 0 }) unitPriceCents: number;
}

@Schema({ timestamps: true, collection: 'orders', toJSON: defaultJson })
export class Order {
  id: string;
  @Prop({ required: true, index: true }) userId: string;
  /** reserva no inventory-service que segura os lugares; único = 1 pedido por reserva */
  @Prop({ required: true, unique: true }) reservationId: string;
  @Prop({ type: String, required: true, enum: OrderStatus, default: OrderStatus.PENDING_PAYMENT })
  status: OrderStatus;
  @Prop({ required: true, min: 0 }) totalCents: number;
  /** id da transação no parceiro de pagamento */
  @Prop({ type: String, default: null }) paymentReference: string | null;
  @Prop({ type: String, default: null }) paymentUrl: string | null;
  @Prop({ type: Date, default: null }) paidAt: Date | null;
  @Prop({ type: String, default: null }) paymentMethod: string | null;
  @Prop({ type: Number, min: 0, default: null }) processingFeeCents: number | null;
  @Prop({ type: Number, min: 0, default: null }) refundedCents: number | null;
  @Prop({ type: Date, default: null }) refundedAt: Date | null;
  @Prop({ type: [SchemaFactory.createForClass(OrderItem)], default: [] }) items: OrderItem[];
  createdAt: Date;
}

export type OrderDocument = HydratedDocument<Order>;
export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ 'items.eventId': 1, status: 1 });
