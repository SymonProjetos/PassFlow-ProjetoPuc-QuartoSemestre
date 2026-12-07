import {
  computeNetRevenueCents,
  getActiveEvents,
  getSaoPauloDateKey,
} from '@/features/dashboard/dashboard.helpers';
import { ApiError } from '@/services/api';
import type {
  EventDashboardData,
  SaleOrderRecord,
  SaleOrderStatus,
} from '@/services/dashboard';
import type { EventSummary } from '@/services/events';
import { colors } from '@/theme';
import { messageFromError } from '@/utils/validation';

export type SalesStatusFilter = 'all' | SaleOrderStatus;

export interface EventSalesMetrics {
  soldTickets: number;
  totalCapacity: number;
  netRevenueCents: number;
  approvedOrders: number;
  availableTickets: number | null;
  pendingReservations: number;
  salesActive: boolean;
  salesStatusLabel: string;
}

export interface SalesOrderDayGroup {
  dateKey: string;
  label: string;
  orders: SaleOrderRecord[];
}

export interface SalesOrdersFilterParams {
  query: string;
  status: SalesStatusFilter;
  paymentMethod: string;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const y = String(next.getUTCFullYear()).padStart(4, '0');
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateKeyBr(dateKey: string): string {
  const [year, month, day] = dateKey.split('-');
  if (!year || !month || !day) return dateKey;
  return `${day}/${month}/${year}`;
}

/**
 * Ordena e filtra os eventos para a tela de vendas:
 * mantém apenas eventos ativos (exclui passados, encerrados, cancelados e rascunhos).
 */
export function selectSalesEvents(events: EventSummary[], now = Date.now()): EventSummary[] {
  return getActiveEvents(events, now);
}

/** Compõe os KPIs do evento selecionado para o card de resumo de vendas. */
export function computeEventSalesMetrics(
  event: EventSummary,
  eventOrders: SaleOrderRecord[],
  dashboard: EventDashboardData | null,
): EventSalesMetrics {
  const totalCapacity = (event.sectors ?? []).reduce(
    (sum, sector) => sum + Math.max(0, sector.capacity ?? 0),
    0,
  );

  const paidOrders = eventOrders.filter((order) => order.status === 'paid');
  const approvedOrders = paidOrders.length;
  const pendingReservations = eventOrders.filter(
    (order) => order.status === 'pending_payment',
  ).length;
  const ordersSoldTickets = paidOrders.reduce(
    (sum, order) => sum + Math.max(0, order.quantity ?? 0),
    0,
  );

  const salesList = dashboard?.sales ?? [];
  const soldTickets =
    salesList.length > 0
      ? salesList.reduce((sum, item) => sum + Math.max(0, item.sold), 0)
      : ordersSoldTickets;

  const availableTickets =
    totalCapacity > 0 ? Math.max(0, totalCapacity - soldTickets) : null;

  const netRevenueCents = dashboard
    ? computeNetRevenueCents(dashboard)
    : paidOrders.reduce((sum, order) => sum + Math.max(0, order.totalCents), 0);

  const isPublished = !event.status || event.status === 'published';
  const salesActive =
    isPublished &&
    event.salesEnabled !== false &&
    (totalCapacity === 0 || (availableTickets ?? 0) > 0);

  return {
    soldTickets,
    totalCapacity,
    netRevenueCents,
    approvedOrders,
    availableTickets,
    pendingReservations,
    salesActive,
    salesStatusLabel: salesActive ? 'Vendas Ativas' : 'Vendas Encerradas',
  };
}

/** Rótulo legível da forma de pagamento vinda do pedido. */
export function paymentMethodLabel(method: string): string {
  const normalized = (method ?? '').trim().toLowerCase();
  if (!normalized || normalized === 'unknown') return 'Não informado';
  if (normalized === 'pix') return 'Pix';
  if (normalized === 'card_credit') return 'Cartão de Crédito';
  if (normalized === 'card_debit') return 'Cartão de Débito';
  if (normalized === 'card_prepaid') return 'Cartão Pré-pago';
  if (normalized === 'boleto') return 'Boleto';
  if (normalized === 'card' || normalized === 'card_unknown') return 'Cartão';
  return normalized.replace(/_/g, ' ');
}

/** Subtítulo da linha do pedido: ingresso(s) e forma de pagamento quando conhecida. */
export function formatOrderSubtitle(order: SaleOrderRecord): string {
  const method = (order.paymentMethod ?? '').trim().toLowerCase();
  if (method && method !== 'unknown') {
    return `${order.ticketLabel} - ${paymentMethodLabel(order.paymentMethod)}`;
  }
  return order.ticketLabel;
}

/** Texto e cor do indicador de status exibido na lista mobile de vendas. */
export function getMobileOrderStatusMeta(status: SaleOrderStatus): {
  label: string;
  dotColor: string;
} {
  switch (status) {
    case 'paid':
      return { label: 'Pago', dotColor: '#2E9E47' };
    case 'pending_payment':
      return { label: 'Aguardando', dotColor: '#EA8C00' };
    case 'cancelled':
      return { label: 'Cancelado', dotColor: colors.danger };
    case 'refunded':
      return { label: 'Reembolsado', dotColor: colors.textMuted };
  }
}

/** Filtra pedidos por busca textual, status e forma de pagamento. */
export function filterSalesOrders(
  orders: SaleOrderRecord[],
  { query, status, paymentMethod }: SalesOrdersFilterParams,
): SaleOrderRecord[] {
  const normalizedQuery = normalizeSearchText(query);

  return orders.filter((order) => {
    if (status !== 'all' && order.status !== status) return false;
    const orderPayment = order.paymentMethod || 'unknown';
    if (paymentMethod !== 'all' && orderPayment !== paymentMethod) return false;

    if (!normalizedQuery) return true;

    const haystack = normalizeSearchText(
      `${order.orderNumber} ${order.id} ${order.customer.name} ${order.customer.email} ${order.ticketLabel} ${paymentMethodLabel(order.paymentMethod)}`,
    );
    return haystack.includes(normalizedQuery);
  });
}

/** Agrupa pedidos por dia em America/Sao_Paulo ("HOJE", "ONTEM" ou "DD/MM/YYYY"). */
export function groupOrdersByDay(
  orders: SaleOrderRecord[],
  now = Date.now(),
): SalesOrderDayGroup[] {
  const todayKey = getSaoPauloDateKey(new Date(now));
  const yesterdayKey = addDaysToDateKey(todayKey, -1);

  const groupsMap = new Map<string, SalesOrderDayGroup>();

  for (const order of orders) {
    const parsed = new Date(order.createdAt);
    const isValid = !Number.isNaN(parsed.getTime());
    const dateKey = isValid ? getSaoPauloDateKey(parsed) : 'sem-data';

    let label = 'SEM DATA';
    if (isValid) {
      if (dateKey === todayKey) label = 'HOJE';
      else if (dateKey === yesterdayKey) label = 'ONTEM';
      else label = formatDateKeyBr(dateKey);
    }

    const existing = groupsMap.get(dateKey);
    if (existing) {
      existing.orders.push(order);
    } else {
      groupsMap.set(dateKey, { dateKey, label, orders: [order] });
    }
  }

  return [...groupsMap.values()];
}

/** Mensagem amigável de erro para chamadas de vendas (incluindo 502 do gateway). */
export function getSalesErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 502) {
    return 'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.';
  }
  return messageFromError(error, 'Não foi possível carregar os pedidos de vendas.');
}
