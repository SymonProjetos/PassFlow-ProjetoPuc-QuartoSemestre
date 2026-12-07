import { getSaoPauloDateKey } from '@/features/dashboard/dashboard.helpers';
import type { OrderStatus, TicketRecord, TicketStatus } from '@/services/commerce';
import type { EventStatus, EventSummary } from '@/services/events';

const SAO_PAULO_TZ = 'America/Sao_Paulo';

export function formatCurrency(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: SAO_PAULO_TZ,
  }).format(new Date(value));
}

export function formatShortDate(value: string) {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: SAO_PAULO_TZ,
  }).format(new Date(value));
  return formatted.replace(/\./g, '');
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: SAO_PAULO_TZ,
  }).format(new Date(value));
}

export function formatClockTime(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: SAO_PAULO_TZ,
  }).format(date);
}

export function formatTicketDateParts(value: string) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: SAO_PAULO_TZ,
  }).formatToParts(date);

  const lookup = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  const month = lookup('month').replace(/\./g, '').toUpperCase() || '—';
  const day = lookup('day') || '—';
  const year = lookup('year') || '';
  const hour = lookup('hour');
  const minute = lookup('minute');
  const time = hour && minute ? `${hour}:${minute}` : formatTime(value);

  return { month, day, year, time };
}

export function formatTicketCode(code: string) {
  const clean = code.trim();
  const groups = clean.match(/.{1,4}/g);
  return groups ? groups.join(' - ') : clean;
}

export function ticketStatusLabel(status: TicketStatus) {
  switch (status) {
    case 'valid':
      return 'Válido';
    case 'used':
      return 'Utilizado';
    case 'cancelled':
      return 'Cancelado';
  }
}

export function orderStatusLabel(status: OrderStatus) {
  switch (status) {
    case 'paid':
      return 'Pago';
    case 'pending_payment':
      return 'Aguardando pagamento';
    case 'cancelled':
      return 'Cancelado';
    case 'refunded':
      return 'Reembolsado';
  }
}

export function eventStatusLabel(status: EventStatus) {
  switch (status) {
    case 'draft':
      return 'Rascunho';
    case 'published':
      return 'Publicado';
    case 'cancelled':
      return 'Cancelado';
    case 'finished':
      return 'Encerrado';
  }
}

export function remainingSeconds(expiresAt: string, now = Date.now()) {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
}

export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function isEventUpcoming(startsAt: string, now = Date.now()) {
  return new Date(startsAt).getTime() > now;
}

export type TicketEventExpirationInput = Pick<EventSummary, 'startsAt' | 'endsAt' | 'status'>;

/**
 * Timestamp (ms) em que o evento expira para fins de exibição/uso do ingresso:
 * - Usa `endsAt` quando informado.
 * - Sem `endsAt`, expira ao final do dia do evento em America/Sao_Paulo (00:00 do dia seguinte).
 */
export function getTicketEventExpirationMs(event?: TicketEventExpirationInput | null): number | null {
  if (!event) return null;

  if (event.endsAt) {
    const endsMs = new Date(event.endsAt).getTime();
    if (!Number.isNaN(endsMs)) return endsMs;
  }

  const rawStart = event.startsAt?.trim();
  if (!rawStart) return null;

  let dayKey: string;
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawStart)) {
    dayKey = rawStart;
  } else {
    const startsMs = new Date(rawStart).getTime();
    if (Number.isNaN(startsMs)) return null;
    dayKey = getSaoPauloDateKey(new Date(startsMs));
  }

  const [year, month, day] = dayKey.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const nextDayKey = `${String(next.getUTCFullYear()).padStart(4, '0')}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
  return new Date(`${nextDayKey}T00:00:00.000-03:00`).getTime();
}

/** Indica se o evento do ingresso já foi encerrado/cancelado ou passou do horário de término. */
export function isTicketEventEnded(
  event?: TicketEventExpirationInput | null,
  now = Date.now(),
): boolean {
  if (!event) return false;
  if (event.status === 'finished' || event.status === 'cancelled') return true;
  const expiryMs = getTicketEventExpirationMs(event);
  return expiryMs !== null && now >= expiryMs;
}

/** Ingresso ativo: status `valid` e evento ainda não encerrado. */
export function isTicketActive(
  ticket: Pick<TicketRecord, 'status'>,
  event?: TicketEventExpirationInput | null,
  now = Date.now(),
): boolean {
  return ticket.status === 'valid' && !isTicketEventEnded(event, now);
}
