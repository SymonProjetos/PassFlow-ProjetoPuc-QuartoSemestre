/**
 * Contratos das mensagens assíncronas trocadas via RabbitMQ.
 *
 * Regra: todo evento novo entra aqui (nome + payload), para que produtor e
 * consumidor compartilhem o mesmo tipo. Consumidores devem ser IDEMPOTENTES
 * (a mesma mensagem pode chegar mais de uma vez).
 */

/** Filas — cada serviço consome da sua própria fila. */
export const QUEUES = {
  INVENTORY: 'inventory_events',
  ORDERS: 'orders_events',
  TICKETS: 'tickets_events',
  NOTIFICATIONS: 'notifications_events',
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

/** Nomes (patterns) dos eventos. */
export const EVENTS = {
  /** orders → tickets (emitir ingressos), inventory (confirmar reserva) e notifications */
  ORDER_PAID: 'order.paid',
  /** orders → inventory (liberar reserva) */
  ORDER_CANCELLED: 'order.cancelled',
  /** inventory → orders (cancelar pedido pendente cuja reserva expirou) */
  RESERVATION_EXPIRED: 'reservation.expired',
  /** catalog → inventory (criar o estoque dos setores/assentos do evento) */
  EVENT_PUBLISHED: 'event.published',

  /** RF-120 */
  EVENT_REMINDER: 'event.reminder',
  EVENT_UPDATED: 'event.updated',

  /** RF-115 */
  TICKET_TRANSFERRED: 'ticket.transferred',
} as const;

export interface EventPublishedEvent {
  eventId: string;
  kind: 'seated' | 'sectored';
  sectors: { sectorId: string; capacity: number; seatCodes: string[]; blockedSeatCodes?: string[] }[];
}

export interface OrderItemPayload {
  eventId: string;
  sectorId: string;
  /** preenchido apenas em eventos com lugar marcado */
  seatId: string | null;
  quantity: number;
}

export interface OrderPaidEvent {
  orderId: string;
  userId: string;
  reservationId: string;
  items: OrderItemPayload[];
  paidAt: string;
}

export interface OrderCancelledEvent {
  orderId: string;
  reservationId: string;
  reason: string;
}

export interface ReservationExpiredEvent {
  reservationId: string;
  expiredAt: string;
}

/** RF-120 */
export interface EventReminderEvent {
  userId: string;
  eventName: string;
}
export interface EventUpdatedEvent {
  userId: string;
  eventName: string;
  changes: string;
}

/** RF-115 */
export interface TicketTransferredEvent {
  ticketId: string;
  senderEmail: string;
  recipientEmail: string;
}
