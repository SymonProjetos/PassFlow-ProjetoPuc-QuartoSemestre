import { formatTime } from '@/features/commerce/format';
import { ApiError } from '@/services/api';
import type { EventDashboardData } from '@/services/dashboard';
import type { EventSummary } from '@/services/events';
import { messageFromError } from '@/utils/validation';

const SAO_PAULO_TZ = 'America/Sao_Paulo';

export interface SectorOccupancyRow {
  id: string;
  name: string;
  present: number;
  sold: number;
  percent: number;
}

export interface DashboardMetrics {
  checkedIn: number;
  issued: number;
  occupancyPercent: number;
  totalSold: number;
  totalCapacity: number;
  remainingTickets: number;
  remainingLabel: string;
  netRevenueCents: number;
  salesStatusLabel: string;
  sectors: SectorOccupancyRow[];
}

function getDatePartsInSaoPaulo(date: Date) {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: SAO_PAULO_TZ,
  }).formatToParts(date);

  const lookup = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return {
    year: lookup('year'),
    month: lookup('month'),
    day: lookup('day'),
  };
}

/** Chave YYYY-MM-DD no fuso America/Sao_Paulo para comparações independentes do aparelho. */
export function getSaoPauloDateKey(date: Date): string {
  const { year, month, day } = getDatePartsInSaoPaulo(date);
  return `${year}-${month}-${day}`;
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const y = String(next.getUTCFullYear()).padStart(4, '0');
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Evento ativo para o dashboard mobile (RF-119):
 * - Somente eventos publicados (exclui draft, cancelled e finished).
 * - Exclui eventos que já passaram: usa `endsAt` quando presente; sem `endsAt`,
 *   mantém eventos do dia de hoje (em andamento) e futuros em America/Sao_Paulo.
 */
export function isEventActive(event: EventSummary, now = Date.now()): boolean {
  if (
    event.status === 'draft' ||
    event.status === 'cancelled' ||
    event.status === 'finished'
  ) {
    return false;
  }

  if (event.endsAt) {
    const endsMs = new Date(event.endsAt).getTime();
    if (!Number.isNaN(endsMs)) {
      return endsMs >= now;
    }
  }

  const startsMs = new Date(event.startsAt).getTime();
  if (Number.isNaN(startsMs)) return false;
  if (startsMs >= now) return true;

  const eventDayKey = getSaoPauloDateKey(new Date(startsMs));
  const todayKey = getSaoPauloDateKey(new Date(now));
  return eventDayKey >= todayKey;
}

/** Verdadeiro quando o evento está ativo e já atingiu o horário de início. */
export function isEventOngoing(event: EventSummary, now = Date.now()): boolean {
  if (!isEventActive(event, now)) return false;
  const startsMs = new Date(event.startsAt).getTime();
  return !Number.isNaN(startsMs) && startsMs <= now;
}

/**
 * Filtra eventos ativos e ordena por prioridade de operação:
 * 1) Em andamento agora (mais antigo primeiro)
 * 2) Eventos de hoje que ainda vão começar (mais próximo primeiro)
 * 3) Próximos eventos futuros (mais próximo primeiro)
 */
export function getActiveEvents(events: EventSummary[], now = Date.now()): EventSummary[] {
  const todayKey = getSaoPauloDateKey(new Date(now));

  const priorityTier = (event: EventSummary): number => {
    if (isEventOngoing(event, now)) return 0;
    const startsDate = new Date(event.startsAt);
    if (!Number.isNaN(startsDate.getTime()) && getSaoPauloDateKey(startsDate) === todayKey) {
      return 1;
    }
    return 2;
  };

  return events
    .filter((event) => isEventActive(event, now))
    .sort((left, right) => {
      const tierDiff = priorityTier(left) - priorityTier(right);
      if (tierDiff !== 0) return tierDiff;
      return new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime();
    });
}

/** Seleciona o evento preferido (se ativo) ou o evento do dia / mais próximo. */
export function selectDefaultActiveEvent(
  activeEvents: EventSummary[],
  preferredEventId?: string,
): EventSummary | null {
  if (activeEvents.length === 0) return null;
  if (preferredEventId) {
    const matched = activeEvents.find((event) => event.id === preferredEventId);
    if (matched) return matched;
  }
  return activeEvents[0];
}

/** Busca local sem diferenciar acentos ou maiúsculas/minúsculas. */
export function filterActiveEventsByQuery(events: EventSummary[], query: string): EventSummary[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return events;

  return events.filter((event) => {
    const haystack = normalizeSearchText(
      `${event.title} ${event.venue?.city ?? ''} ${event.venue?.name ?? ''}`,
    );
    return haystack.includes(normalized);
  });
}

/** Rótulo de status exibido no badge do card principal do dashboard. */
export function getEventStatusBadge(event: EventSummary, now = Date.now()): string {
  if (isEventOngoing(event, now)) return 'Em Andamento';
  const startsDate = new Date(event.startsAt);
  if (
    !Number.isNaN(startsDate.getTime()) &&
    getSaoPauloDateKey(startsDate) === getSaoPauloDateKey(new Date(now))
  ) {
    return 'Hoje';
  }
  return 'Em Breve';
}

/** Ex.: "Rio de Janeiro, RJ - Hoje, 16:00" ou "São Paulo, SP - 12/12, 20:00". */
export function formatEventScheduleMeta(event: EventSummary, now = Date.now()): string {
  const location =
    event.venue?.city && event.venue?.state
      ? `${event.venue.city}, ${event.venue.state}`
      : event.venue?.city || event.venue?.name || 'Local a definir';

  const startsDate = new Date(event.startsAt);
  if (Number.isNaN(startsDate.getTime())) return location;

  const eventDayKey = getSaoPauloDateKey(startsDate);
  const todayKey = getSaoPauloDateKey(new Date(now));
  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const timeText = formatTime(event.startsAt);

  if (eventDayKey === todayKey) {
    return `${location} - Hoje, ${timeText}`;
  }
  if (eventDayKey === tomorrowKey) {
    return `${location} - Amanhã, ${timeText}`;
  }

  const { day, month } = getDatePartsInSaoPaulo(startsDate);
  return `${location} - ${day}/${month}, ${timeText}`;
}

/** Inteiro formatado no padrão pt-BR (ex.: 2.140). */
export function formatCount(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return new Intl.NumberFormat('pt-BR').format(safe);
}

/**
 * Calcula a receita líquida em centavos (soma inteira antes de formatar):
 * - Quando `financial.dailySales` possui taxas completas de todos os pedidos,
 *   deduz taxas de processamento e reembolsos.
 * - Caso contrário, usa a soma de `sales[].revenueCents` (já exclui reembolsados).
 */
export function computeNetRevenueCents(dashboard: EventDashboardData): number {
  const salesPaidRevenueCents = (dashboard.sales ?? []).reduce(
    (sum, item) => sum + (Number.isFinite(item.revenueCents) ? item.revenueCents : 0),
    0,
  );

  const dailySales = dashboard.financial?.dailySales ?? [];
  if (dailySales.length > 0) {
    const totalSaleOrders = dailySales.reduce((sum, item) => sum + item.saleOrders, 0);
    const totalFeeOrders = dailySales.reduce((sum, item) => sum + item.feeOrders, 0);
    if (totalSaleOrders > 0 && totalFeeOrders === totalSaleOrders) {
      const dailyRevenue = dailySales.reduce((sum, item) => sum + item.revenueCents, 0);
      const dailyFees = dailySales.reduce((sum, item) => sum + item.processingFeesCents, 0);
      const dailyRefunds = (dashboard.financial?.dailyRefunds ?? []).reduce(
        (sum, item) => sum + item.refundedCents,
        0,
      );
      return Math.max(0, dailyRevenue - dailyFees - dailyRefunds);
    }
  }

  return Math.max(0, salesPaidRevenueCents);
}

/** Compõe todos os indicadores e linhas de lotação por setor exibidos no dashboard. */
export function computeDashboardMetrics(
  event: EventSummary,
  dashboard: EventDashboardData,
): DashboardMetrics {
  const checkedIn = Math.max(0, dashboard.attendance?.checkedIn ?? 0);
  const issued = Math.max(0, dashboard.attendance?.issued ?? 0);
  const rawRate = dashboard.attendance?.occupancyRate;
  const computedRate =
    issued > 0
      ? Number.isFinite(rawRate)
        ? rawRate
        : (checkedIn / issued) * 100
      : 0;
  const occupancyPercent = Math.min(100, Math.max(0, Math.round(computedRate)));

  const salesList = dashboard.sales ?? [];
  const salesSoldSum = salesList.reduce((sum, item) => sum + Math.max(0, item.sold), 0);
  const totalSold = salesList.length > 0 ? salesSoldSum : issued;
  const totalCapacity = (event.sectors ?? []).reduce(
    (sum, sector) => sum + Math.max(0, sector.capacity ?? 0),
    0,
  );
  const remainingTickets = Math.max(0, totalCapacity - totalSold);
  const remainingLabel =
    totalCapacity > 0 && remainingTickets === 0
      ? 'Esgotado'
      : `${formatCount(remainingTickets)} restantes`;

  const netRevenueCents = computeNetRevenueCents(dashboard);
  const isPublished = !event.status || event.status === 'published';
  const salesStatusLabel =
    isPublished && event.salesEnabled !== false && (totalCapacity === 0 || remainingTickets > 0)
      ? 'Vendas ativas'
      : 'Vendas encerradas';

  const salesBySector = new Map(salesList.map((item) => [item.sectorId, item]));
  const attendanceBySector = new Map(
    (dashboard.attendance?.bySector ?? []).map((item) => [item.sectorId, item]),
  );

  const seen = new Set<string>();
  const sectors: SectorOccupancyRow[] = [];

  for (const sector of event.sectors ?? []) {
    seen.add(sector.id);
    const salesEntry = salesBySector.get(sector.id);
    const attendanceEntry = attendanceBySector.get(sector.id);
    const sold = Math.max(0, salesEntry?.sold ?? attendanceEntry?.issued ?? 0);
    const present = Math.max(0, attendanceEntry?.checkedIn ?? 0);
    const percent = sold > 0 ? Math.min(100, Math.max(0, Math.round((present / sold) * 100))) : 0;

    sectors.push({
      id: sector.id,
      name: sector.name,
      present,
      sold,
      percent,
    });
  }

  for (const sectorId of new Set([...salesBySector.keys(), ...attendanceBySector.keys()])) {
    if (seen.has(sectorId)) continue;
    const salesEntry = salesBySector.get(sectorId);
    const attendanceEntry = attendanceBySector.get(sectorId);
    const sold = Math.max(0, salesEntry?.sold ?? attendanceEntry?.issued ?? 0);
    const present = Math.max(0, attendanceEntry?.checkedIn ?? 0);
    const percent = sold > 0 ? Math.min(100, Math.max(0, Math.round((present / sold) * 100))) : 0;

    sectors.push({
      id: sectorId,
      name: `Setor (${sectorId})`,
      present,
      sold,
      percent,
    });
  }

  return {
    checkedIn,
    issued,
    occupancyPercent,
    totalSold,
    totalCapacity,
    remainingTickets,
    remainingLabel,
    netRevenueCents,
    salesStatusLabel,
    sectors,
  };
}

/** Formata o tempo decorrido da atividade recente na portaria ("Agora", "Há 2 min", "Há 1 h"). */
export function formatRelativeActivityTime(iso: string, now = Date.now()): string {
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return '';

  const diffMs = Math.max(0, now - timestamp);
  const diffSeconds = Math.floor(diffMs / 1000);
  if (diffSeconds < 60) return 'Agora';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `Há ${diffMinutes} min`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `Há ${diffHours} h`;

  return formatTime(iso);
}

/** Mensagem amigável de erro para chamadas do dashboard (incluindo 502 do gateway). */
export function getDashboardErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 502) {
    return 'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.';
  }
  return messageFromError(error, 'Não foi possível carregar os indicadores do evento.');
}
