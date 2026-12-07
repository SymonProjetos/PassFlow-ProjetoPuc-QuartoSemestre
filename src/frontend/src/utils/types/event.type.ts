export enum EventStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  FINISHED = 'finished',
  CANCELLED = 'cancelled',
}

/** Limites de produto alinhados às validações de CreateEventDto no backend. */
export const EVENT_FIELD_LIMITS = {
  title: 120,
  description: 10_000,
  category: 80,
  venueName: 160,
  address: 300,
  venueNumber: 20,
  venueComplement: 120,
  venueState: 2,
  venueCep: 9,
  city: 100,
  sectorName: 100,
  seatCode: 32,
  seatRow: 16,
  imageUrl: 2048,
} as const;

/** Rótulos exibidos nas telas para cada status de evento. */
export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  [EventStatus.DRAFT]: 'Rascunho',
  [EventStatus.PUBLISHED]: 'Publicado',
  [EventStatus.FINISHED]: 'Encerrado',
  [EventStatus.CANCELLED]: 'Cancelado',
};

export interface EventSeat {
  code: string;
}

export interface EventSector {
  id: string;
  name: string;
  capacity: number;
  priceCents: number;
  seats?: EventSeat[];
}

export interface EventSummarySector {
  id: string;
  name: string;
  capacity?: number;
  priceCents?: number;
}

export interface EventVenue {
  name: string;
  address?: string;
  number?: string;
  complement?: string;
  state?: string;
  cep?: string;
  city: string;
}

/** Contrato resumido de evento devolvido pelo catalog-service (RF-119). */
export interface EventSummary {
  id: string;
  title: string;
  startsAt: string;
  endsAt?: string;
  status?: EventStatus;
  category?: string;
  kind?: 'seated' | 'sectored';
  imageUrl?: string;
  venue: EventVenue;
  sectors: EventSummarySector[];
}

export interface Event {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'published' | 'cancelled';
  category: string;
  city: string;
  venue: string;
  startsAt: string;
  imageUrl?: string;
  kind: 'general_admission' | 'seated';
  sectors: EventSector[];
  organizerId?: string;
  createdAt?: string;
}

