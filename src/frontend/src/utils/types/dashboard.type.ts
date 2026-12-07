/** Vendas agregadas por setor vindas de GET /orders/reports/events/:eventId. */
export interface SectorSales {
  sectorId: string;
  sold: number;
  revenueCents: number;
}

/** Ponto da série horária de entradas (time em UTC ISO 8601). */
export interface CheckinTimeseriesPoint {
  time: string;
  count: number;
}

/** Indicadores de presença vindos de GET /tickets/reports/events/:eventId. */
export interface EventAttendance {
  issued: number;
  checkedIn: number;
  /** Já vem em escala de 0 a 100 (ex.: 75.5 representa 75,5%). */
  occupancyRate: number;
  timeseries: CheckinTimeseriesPoint[];
}

export interface DailySalesPoint {
  date: string;
  sold: number;
  revenueCents: number;
  saleOrders: number;
  processingFeesCents: number;
  feeOrders: number;
}

export interface DailyPaymentMethodPoint {
  date: string;
  method: string;
  orders: number;
  revenueCents: number;
}

export interface DailySectorSalesPoint {
  date: string;
  sectorId: string;
  sold: number;
  revenueCents: number;
}

export interface DailyRefundPoint {
  date: string;
  refundedOrders: number;
  refundedCents: number;
}

export interface DailyPendingReservationPoint {
  date: string;
  pendingOrders: number;
}

export interface EventFinancialAnalytics {
  dailySales: DailySalesPoint[];
  dailyPaymentMethods: DailyPaymentMethodPoint[];
  dailySectorSales: DailySectorSalesPoint[];
  dailyRefunds: DailyRefundPoint[];
  dailyPendingReservations: DailyPendingReservationPoint[];
}

/** Resposta agregada de GET /dashboard/events/:eventId no API Gateway (RF-119). */
export interface EventDashboardData {
  eventId: string;
  sales: SectorSales[];
  attendance: EventAttendance;
  financial: EventFinancialAnalytics;
}

export interface SaleOrderCustomer {
  id: string;
  name: string;
  email: string;
}

export interface SaleOrderEvent {
  id: string;
  title: string;
  startsAt: string;
  status?: string;
}

export interface SaleOrderItemDetail {
  sectorId: string;
  sectorName: string;
  seatId: string | null;
  quantity: number;
  unitPriceCents: number;
}

export type SaleOrderStatus = 'paid' | 'pending_payment' | 'cancelled' | 'refunded';

export interface SaleOrderRecord {
  id: string;
  orderNumber: string;
  customer: SaleOrderCustomer;
  event: SaleOrderEvent;
  items: SaleOrderItemDetail[];
  ticketLabel: string;
  quantity: number;
  totalCents: number;
  paymentMethod: string;
  paymentReference: string | null;
  status: SaleOrderStatus;
  createdAt: string;
  paidAt: string | null;
}

export interface SalesSummaryTrends {
  soldTicketsPct: number | null;
  approvedOrdersPct: number | null;
  pendingReservationsPct: number | null;
}

export interface OrganizerSalesSummary {
  soldTickets: number;
  approvedOrders: number;
  availableTickets: number | null;
  pendingReservations: number;
  totalOrders: number;
  totalCapacity: number;
  activeEvents: number;
  trends: SalesSummaryTrends;
}

/** Resposta consolidada de GET /dashboard/sales no API Gateway (Gestão de Vendas). */
export interface OrganizerSalesResponse {
  summary: OrganizerSalesSummary;
  events: SaleOrderEvent[];
  items: SaleOrderRecord[];
  unavailableEventsCount: number;
}

