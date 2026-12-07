export enum OrderStatus {
  PENDING_PAYMENT = 'pending_payment',
  PAID = 'paid',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

/** Rótulos em português exibidos nas telas para cada status do pedido. */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  [OrderStatus.PENDING_PAYMENT]: 'Aguardando pagamento',
  [OrderStatus.PAID]: 'Pago',
  [OrderStatus.CANCELLED]: 'Cancelado',
  [OrderStatus.REFUNDED]: 'Reembolsado',
};

export interface OrderItem {
  eventId: string;
  sectorId: string;
  seatId?: string | null;
  quantity: number;
  unitPriceCents: number;
}

export interface Order {
  id: string;
  userId: string;
  reservationId: string;
  status: OrderStatus;
  totalCents: number;
  paymentReference?: string | null;
  paymentUrl?: string | null;
  paidAt?: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface CreateOrderPayload {
  reservationId: string;
}

