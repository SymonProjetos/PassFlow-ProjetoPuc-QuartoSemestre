import * as ExpoLinking from 'expo-linking';
import { http } from './api';

export interface ReservationItem {
  sectorId: string;
  seatId?: string;
  quantity: number;
}

export interface Reservation {
  id: string;
  eventId: string;
  status: 'pending' | 'confirmed' | 'released' | 'expired';
  expiresAt: string;
  items: ReservationItem[];
}

export interface OrderItem {
  eventId: string;
  sectorId: string;
  seatId: string | null;
  quantity: number;
  unitPriceCents: number;
}

export interface OrderRecord {
  id: string;
  reservationId: string;
  status: 'pending_payment' | 'paid' | 'cancelled' | 'refunded';
  totalCents: number;
  paymentUrl: string | null;
  paidAt: string | null;
  createdAt: string;
  refundedAt: string | null;
  items: OrderItem[];
}

export interface TicketRecord {
  id: string;
  code: string;
  orderId: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  status: 'valid' | 'used' | 'cancelled';
  usedAt: string | null;
  createdAt: string;
}

export type ReservationStatus = Reservation['status'];
export type OrderStatus = OrderRecord['status'];
export type TicketStatus = TicketRecord['status'];

export interface InventoryAvailability {
  eventId: string;
  sectors: { sectorId: string; capacity: number; available: number }[];
  takenSeats: { sectorId: string; seatCode: string }[];
}

export async function getAvailability(eventId: string) {
  const { data } = await http.get<InventoryAvailability>(`/inventory/events/${encodeURIComponent(eventId)}`);
  return data;
}

export async function createReservation(eventId: string, items: ReservationItem[]) {
  const { data } = await http.post<Reservation>('/reservations', { eventId, items });
  return data;
}

export async function getReservation(id: string) {
  const { data } = await http.get<Reservation>(`/reservations/${encodeURIComponent(id)}`);
  return data;
}

export async function cancelReservation(id: string) {
  await http.delete(`/reservations/${encodeURIComponent(id)}`);
}

export function buildMobilePaymentRedirectUrls() {
  try {
    return {
      successRedirectUrl: ExpoLinking.createURL('/pagamento/sucesso'),
      cancelRedirectUrl: ExpoLinking.createURL('/pagamento/cancelamento'),
    };
  } catch {
    return {
      successRedirectUrl: 'passflow://pagamento/sucesso',
      cancelRedirectUrl: 'passflow://pagamento/cancelamento',
    };
  }
}

export async function createOrder(reservationId: string) {
  const { data } = await http.post<OrderRecord>('/orders', {
    reservationId,
    ...buildMobilePaymentRedirectUrls(),
  });
  return data;
}

export async function getOrder(id: string) {
  const { data } = await http.get<OrderRecord>(`/orders/${encodeURIComponent(id)}`);
  return data;
}

export async function listOrders() {
  const { data } = await http.get<OrderRecord[]>('/orders/me');
  return data;
}

export async function requestRefund(orderId: string) {
  const { data } = await http.post<OrderRecord>(`/orders/${encodeURIComponent(orderId)}/refund`);
  return data;
}

export async function listTickets() {
  const { data } = await http.get<TicketRecord[]>('/tickets/me');
  return data;
}

export async function getTicket(id: string) {
  const { data } = await http.get<TicketRecord>(`/tickets/${encodeURIComponent(id)}`);
  return data;
}

export async function transferTicket(id: string, recipientEmail: string) {
  const { data } = await http.post<TicketRecord>(`/tickets/${encodeURIComponent(id)}/transfer`, {
    recipientEmail,
  });
  return data;
}
