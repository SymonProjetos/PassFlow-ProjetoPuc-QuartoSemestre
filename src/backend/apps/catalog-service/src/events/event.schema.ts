import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { defaultJson } from '@passflow/common';
import { HydratedDocument } from 'mongoose';

/** seated = lugar marcado (cinema/teatro) | sectored = lotação por setor (show/festival) */
export enum EventKind {
  SEATED = 'seated',
  SECTORED = 'sectored',
}

export enum EventStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  FINISHED = 'finished',
  CANCELLED = 'cancelled',
}

@Schema({ _id: false })
export class Venue {
  @Prop({ required: true, maxlength: 160 }) name: string;
  @Prop({ maxlength: 300 }) address?: string;
  @Prop({ maxlength: 20 }) number?: string;
  @Prop({ maxlength: 120 }) complement?: string;
  @Prop({ maxlength: 2 }) state?: string;
  @Prop({ maxlength: 9 }) cep?: string;
  @Prop({ required: true, index: true, maxlength: 100 }) city: string;
}

@Schema({ _id: false })
export class Seat {
  /** código único dentro do evento, ex.: "F12" */
  @Prop({ required: true, maxlength: 32 }) code: string;
  @Prop({ maxlength: 16 }) row?: string;
  @Prop() number?: number;
  /** assento acessível (PcD) — fatores regulatórios, contexto.md 1.2 */
  @Prop({ default: false }) accessible: boolean;
  /** Disponibilidade definida pelo organizador ao configurar o mapa. */
  @Prop({ default: true }) available: boolean;
}

@Schema({ _id: false })
export class TicketVariation {
  @Prop({ required: true, maxlength: 80 }) name: string;
  @Prop({ required: true, min: 0 }) priceCents: number;
  @Prop({ min: 1 }) maxQty?: number;
}
const TicketVariationSchema = SchemaFactory.createForClass(TicketVariation);

@Schema({ _id: false })
export class TicketBatch {
  @Prop({ required: true, maxlength: 100 }) name: string;
  @Prop({ required: true, min: 1 }) totalQty: number;
  @Prop({ type: [TicketVariationSchema], required: true }) variations: TicketVariation[];
}
const TicketBatchSchema = SchemaFactory.createForClass(TicketBatch);

/** Setor embutido no evento. Cada setor ganha um _id próprio (usado como sectorId). */
@Schema({ toJSON: defaultJson })
export class Sector {
  id: string;
  @Prop({ required: true, maxlength: 100 }) name: string;
  /** capacidade máxima (sectored) ou nº de assentos (seated) — RF-105 */
  @Prop({ required: true, min: 0 }) capacity: number;
  /** preço em centavos, para evitar erro de ponto flutuante */
  @Prop({ required: true, min: 0 }) priceCents: number;
  /** mapa de assentos — RF-106 */
  @Prop({ type: [Seat], default: [] }) seats: Seat[];
  @Prop({ type: [TicketBatchSchema], default: [] }) ticketBatches: TicketBatch[];
}
const SectorSchema = SchemaFactory.createForClass(Sector);

/**
 * Documento de evento (MongoDB). Evento + local + setores + assentos em um único
 * documento: a tela de detalhes (RF-108) é atendida com uma leitura só.
 */
@Schema({ timestamps: true, collection: 'events', toJSON: defaultJson })
export class Event {
  id: string;
  @Prop({ required: true, trim: true, maxlength: 120 }) title: string;
  @Prop({ maxlength: 10000 }) description?: string;
  @Prop({ required: true, index: true, maxlength: 80 }) category: string;
  @Prop({ type: String, required: true, enum: EventKind }) kind: EventKind;
  @Prop({ type: Venue, required: true }) venue: Venue;
  @Prop({ required: true, index: true }) startsAt: Date;
  @Prop() endsAt?: Date;
  @Prop({ type: String, enum: EventStatus, default: EventStatus.DRAFT, index: true })
  status: EventStatus;
  @Prop({ default: true }) salesEnabled: boolean;
  @Prop({ default: true }) checkinEnabled: boolean;
  /** id do usuário organizador (vem do JWT) */
  @Prop({ required: true, index: true }) organizerId: string;
  @Prop({ type: [SectorSchema], default: [] }) sectors: Sector[];
  @Prop({ maxlength: 2048 }) imageUrl?: string;
  /** Imagem guardada no Mongo; excluída das consultas normais para evitar respostas grandes. */
  @Prop({ type: Buffer, select: false }) imageData?: Buffer;
  @Prop({ maxlength: 32 }) imageContentType?: string;
}

export type EventDocument = HydratedDocument<Event>;
export const EventSchema = SchemaFactory.createForClass(Event);
EventSchema.index({ title: 'text', description: 'text' });
