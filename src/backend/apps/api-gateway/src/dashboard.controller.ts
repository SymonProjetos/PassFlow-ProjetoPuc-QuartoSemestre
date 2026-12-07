import {
  BadGatewayException,
  Controller,
  Get,
  Headers,
  HttpException,
  Param,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface CatalogSector {
  id: string;
  name: string;
  capacity?: number;
}

interface CatalogEvent {
  id: string;
  title: string;
  startsAt: string;
  status?: string;
  sectors?: CatalogSector[];
}

interface OrderItemRecord {
  eventId: string;
  sectorId: string;
  seatId?: string | null;
  quantity: number;
  unitPriceCents: number;
}

interface OrderRecord {
  id: string;
  userId: string;
  status: 'pending_payment' | 'paid' | 'cancelled' | 'refunded';
  totalCents: number;
  paymentReference?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  items: OrderItemRecord[];
  createdAt: string;
}

interface SectorAttendance {
  sectorId: string;
  issued: number;
  checkedIn: number;
}

interface RecentCheckinRecord {
  id: string;
  userId: string;
  sectorId: string;
  seatId?: string | null;
  usedAt: string;
  validatedBy?: string | null;
}

interface TicketAttendanceReport {
  issued: number;
  checkedIn: number;
  occupancyRate: number;
  timeseries?: Array<{ time: string; count: number }>;
  bySector?: SectorAttendance[];
  recentCheckins?: RecentCheckinRecord[];
}

export interface GateActivityItem {
  id: string;
  attendeeName: string;
  sectorId: string;
  seatId: string | null;
  operatorName: string | null;
  status: 'allowed';
  usedAt: string;
}

interface UserSummary {
  id: string;
  name: string;
  email: string;
}

export interface SaleOrderRecord {
  id: string;
  orderNumber: string;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  event: {
    id: string;
    title: string;
    startsAt: string;
    status?: string;
  };
  items: Array<{
    sectorId: string;
    sectorName: string;
    seatId: string | null;
    quantity: number;
    unitPriceCents: number;
  }>;
  ticketLabel: string;
  quantity: number;
  totalCents: number;
  paymentMethod: string;
  paymentReference: string | null;
  status: OrderRecord['status'];
  createdAt: string;
  paidAt: string | null;
}

function calcTrendPct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/**
 * Agregação no gateway (contexto.md, seção 4): as telas do painel (RF-119)
 * fazem UMA chamada e o gateway compõe a resposta a partir dos microsserviços.
 */
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly config: ConfigService) {}

  /** GET /api/v1/dashboard/sales — pedidos consolidados dos eventos do organizador. */
  @Get('sales')
  async organizerSales(@Headers('authorization') authorization = '') {
    const catalogUrl = this.config.get('CATALOG_SERVICE_URL', 'http://localhost:3002');
    const ordersUrl = this.config.get('ORDERS_SERVICE_URL', 'http://localhost:3004');
    const ticketsUrl = this.config.get('TICKETS_SERVICE_URL', 'http://localhost:3005');
    const identityUrl = this.config.get('IDENTITY_SERVICE_URL', 'http://localhost:3001');

    const events = await this.fetchJson<CatalogEvent[]>(
      `${catalogUrl}/api/v1/events/mine`,
      authorization,
    );

    if (events.length === 0) {
      return {
        summary: {
          soldTickets: 0,
          approvedOrders: 0,
          availableTickets: 0,
          pendingReservations: 0,
          totalOrders: 0,
          totalCapacity: 0,
          activeEvents: 0,
          trends: {
            soldTicketsPct: null,
            approvedOrdersPct: null,
            pendingReservationsPct: null,
          },
        },
        events: [],
        items: [],
        unavailableEventsCount: 0,
      };
    }

    let unavailableEventsCount = 0;
    const perEventResults = await Promise.all(
      events.map(async (event) => {
        const id = encodeURIComponent(event.id);
        const [orders, attendance] = await Promise.all([
          this.fetchJson<OrderRecord[]>(
            `${ordersUrl}/api/v1/orders/reports/events/${id}/orders`,
            authorization,
          ).catch((error: unknown) => {
            if (error instanceof HttpException && (error.getStatus() === 401 || error.getStatus() === 403)) {
              throw error;
            }
            unavailableEventsCount += 1;
            return null;
          }),
          this.fetchJson<TicketAttendanceReport>(
            `${ticketsUrl}/api/v1/tickets/reports/events/${id}`,
            authorization,
          ).catch(() => null),
        ]);

        return { event, orders, attendance };
      }),
    );

    const uniqueUserIds = [
      ...new Set(
        perEventResults.flatMap(({ orders }) => (orders ?? []).map((order) => order.userId)).filter(Boolean),
      ),
    ];

    const userSummaries = uniqueUserIds.length > 0
      ? await this.postJson<UserSummary[]>(
          `${identityUrl}/api/v1/users/summaries`,
          { ids: uniqueUserIds },
          authorization,
        ).catch(() => [])
      : [];

    const usersById = new Map(userSummaries.map((user) => [user.id, user]));
    const ordersMap = new Map<string, SaleOrderRecord>();

    for (const { event, orders } of perEventResults) {
      if (!orders) continue;
      const sectorNames = new Map((event.sectors ?? []).map((sector) => [sector.id, sector.name]));

      for (const order of orders) {
        if (ordersMap.has(order.id)) continue;

        const matchingItems = order.items.filter((item) => item.eventId === event.id);
        const relevantItems = matchingItems.length > 0 ? matchingItems : order.items;
        const enrichedItems = relevantItems.map((item) => ({
          sectorId: item.sectorId,
          sectorName: sectorNames.get(item.sectorId) ?? `Setor (${item.sectorId})`,
          seatId: item.seatId ?? null,
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
        }));

        const ticketLabels = [
          ...new Set(
            enrichedItems.map((item) => {
              if (item.seatId) return `${item.sectorName} · Assento ${item.seatId}`;
              return item.quantity > 1 ? `${item.sectorName} (${item.quantity}x)` : item.sectorName;
            }),
          ),
        ];

        const quantity = enrichedItems.reduce((sum, item) => sum + item.quantity, 0);
        const customer = usersById.get(order.userId);

        ordersMap.set(order.id, {
          id: order.id,
          orderNumber: order.id.slice(-8).toUpperCase(),
          customer: {
            id: order.userId,
            name: customer?.name ?? 'Cliente',
            email: customer?.email ?? '',
          },
          event: {
            id: event.id,
            title: event.title,
            startsAt: event.startsAt,
            status: event.status,
          },
          items: enrichedItems,
          ticketLabel: ticketLabels.join(', ') || 'Ingresso',
          quantity,
          totalCents: order.totalCents,
          paymentMethod: order.paymentMethod ?? 'unknown',
          paymentReference: order.paymentReference ?? null,
          status: order.status,
          createdAt: order.createdAt,
          paidAt: order.paidAt ?? null,
        });
      }
    }

    const items = [...ordersMap.values()].sort(
      (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
    );

    const publishedResults = perEventResults.filter(({ event }) => event.status === 'published');
    const activeEvents = publishedResults.length;
    const totalCapacity = publishedResults.reduce((sum, { event }) => {
      const sectors = event.sectors ?? [];
      return sum + sectors.reduce((secSum, sector) => secSum + (sector.capacity ?? 0), 0);
    }, 0);

    let availableTickets: number | null = 0;
    if (activeEvents > 0) {
      const allAvailableComputable = publishedResults.every(
        ({ event, attendance }) =>
          attendance !== null &&
          (event.sectors ?? []).length > 0 &&
          (event.sectors ?? []).every((sector) => typeof sector.capacity === 'number'),
      );
      if (allAvailableComputable) {
        availableTickets = publishedResults.reduce((sum, { event, attendance }) => {
          const capacity = (event.sectors ?? []).reduce((s, sec) => s + (sec.capacity ?? 0), 0);
          return sum + Math.max(0, capacity - (attendance?.issued ?? 0));
        }, 0);
      } else {
        availableTickets = null;
      }
    }

    const soldTickets = items
      .filter((item) => item.status === 'paid')
      .reduce((sum, item) => sum + item.quantity, 0);
    const approvedOrders = items.filter((item) => item.status === 'paid').length;
    const pendingReservations = items.filter((item) => item.status === 'pending_payment').length;

    const nowMs = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const currentStartMs = nowMs - thirtyDaysMs;
    const previousStartMs = nowMs - thirtyDaysMs * 2;

    let currentSold = 0;
    let previousSold = 0;
    let currentApproved = 0;
    let previousApproved = 0;
    let currentPending = 0;
    let previousPending = 0;

    for (const item of items) {
      const refMs = new Date(item.status === 'paid' && item.paidAt ? item.paidAt : item.createdAt).getTime();
      if (Number.isNaN(refMs)) continue;

      if (item.status === 'paid') {
        if (refMs >= currentStartMs) {
          currentSold += item.quantity;
          currentApproved += 1;
        } else if (refMs >= previousStartMs) {
          previousSold += item.quantity;
          previousApproved += 1;
        }
      } else if (item.status === 'pending_payment') {
        if (refMs >= currentStartMs) {
          currentPending += 1;
        } else if (refMs >= previousStartMs) {
          previousPending += 1;
        }
      }
    }

    return {
      summary: {
        soldTickets,
        approvedOrders,
        availableTickets,
        pendingReservations,
        totalOrders: items.length,
        totalCapacity,
        activeEvents,
        trends: {
          soldTicketsPct: calcTrendPct(currentSold, previousSold),
          approvedOrdersPct: calcTrendPct(currentApproved, previousApproved),
          pendingReservationsPct: calcTrendPct(currentPending, previousPending),
        },
      },
      events: events.map((event) => ({
        id: event.id,
        title: event.title,
        startsAt: event.startsAt,
        status: event.status,
      })),
      items,
      unavailableEventsCount,
    };
  }

  /** GET /api/v1/dashboard/events/:eventId — vendas + público do evento. */
  @Get('events/:eventId')
  async eventDashboard(
    @Param('eventId') eventId: string,
    @Headers('authorization') authorization = '',
  ) {
    const ordersUrl = this.config.get('ORDERS_SERVICE_URL', 'http://localhost:3004');
    const ticketsUrl = this.config.get('TICKETS_SERVICE_URL', 'http://localhost:3005');
    const identityUrl = this.config.get('IDENTITY_SERVICE_URL', 'http://localhost:3001');
    const id = encodeURIComponent(eventId);

    const [sales, attendance, financial] = await Promise.all([
      this.fetchJson(`${ordersUrl}/api/v1/orders/reports/events/${id}`, authorization),
      this.fetchJson<TicketAttendanceReport>(
        `${ticketsUrl}/api/v1/tickets/reports/events/${id}`,
        authorization,
      ),
      this.fetchJson(`${ordersUrl}/api/v1/orders/reports/events/${id}/financial`, authorization),
    ]);

    const recentCheckins = attendance.recentCheckins ?? [];
    const lookupIds = [
      ...new Set(
        recentCheckins
          .flatMap((entry) => [entry.userId, entry.validatedBy])
          .filter((value): value is string => Boolean(value)),
      ),
    ];

    const userSummaries =
      lookupIds.length > 0
        ? await this.postJson<UserSummary[]>(
            `${identityUrl}/api/v1/users/summaries`,
            { ids: lookupIds },
            authorization,
          ).catch(() => [])
        : [];
    const usersById = new Map(userSummaries.map((user) => [user.id, user]));

    const recentActivity: GateActivityItem[] = recentCheckins.map((entry) => ({
      id: entry.id,
      attendeeName: usersById.get(entry.userId)?.name ?? 'Participante',
      sectorId: entry.sectorId,
      seatId: entry.seatId ?? null,
      operatorName: entry.validatedBy ? (usersById.get(entry.validatedBy)?.name ?? null) : null,
      status: 'allowed',
      usedAt: entry.usedAt,
    }));

    return { eventId, sales, attendance, financial, recentActivity };
  }

  private async fetchJson<T = unknown>(url: string, authorization: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { authorization },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new BadGatewayException(`Serviço indisponível: ${new URL(url).host}`);
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new HttpException(body, res.status);
    return body as T;
  }

  private async postJson<T = unknown>(url: string, payload: unknown, authorization: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          authorization,
          'content-type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new BadGatewayException(`Serviço indisponível: ${new URL(url).host}`);
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new HttpException(body, res.status);
    return body as T;
  }
}
