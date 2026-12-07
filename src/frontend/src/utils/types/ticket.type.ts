export enum TicketStatus {
  VALID = 'valid',
  USED = 'used',
  CANCELLED = 'cancelled',
}

/** Rótulos em português exibidos nas telas para cada status do ingresso. */
export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  [TicketStatus.VALID]: 'Válido',
  [TicketStatus.USED]: 'Utilizado',
  [TicketStatus.CANCELLED]: 'Cancelado',
};

export interface Ticket {
  id: string;
  code: string;
  issueKey: string;
  orderId: string;
  userId: string;
  eventId: string;
  sectorId: string;
  seatId?: string | null;
  status: TicketStatus;
  usedAt?: string | null;
  validatedBy?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface TransferTicketPayload {
  recipientEmail: string;
}

