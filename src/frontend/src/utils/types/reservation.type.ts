export enum ReservationStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  RELEASED = 'released',
  EXPIRED = 'expired',
}

export interface ReservationItem {
  sectorId: string;
  seatId?: string | null;
  quantity: number;
}

export interface Reservation {
  id: string;
  userId: string;
  eventId: string;
  status: ReservationStatus;
  expiresAt: string;
  items: ReservationItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface CreateReservationPayload {
  eventId: string;
  items: {
    sectorId: string;
    seatId?: string;
    quantity: number;
  }[];
}

