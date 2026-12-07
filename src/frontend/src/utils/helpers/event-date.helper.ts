const SAO_PAULO_TZ = 'America/Sao_Paulo';

/** Chave YYYY-MM-DD no fuso America/Sao_Paulo para comparações consistentes. */
export function getSaoPauloDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: SAO_PAULO_TZ,
  }).formatToParts(date);

  const lookup = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${lookup('year')}-${lookup('month')}-${lookup('day')}`;
}

/** Início do dia atual no fuso America/Sao_Paulo em ISO 8601 (UTC). */
export function getStartOfTodaySaoPauloIso(now = Date.now()): string {
  const todayKey = getSaoPauloDateKey(new Date(now));
  return new Date(`${todayKey}T00:00:00.000-03:00`).toISOString();
}

export interface PublicEventDateFields {
  startsAt?: string;
  date?: string;
  startDate?: string;
  endsAt?: string;
  status?: string;
}

/**
 * Indica se o evento deve aparecer na vitrine pública (exclui rascunhos,
 * cancelados, encerrados e eventos com data anterior ao momento/dia atual).
 */
export function isPublicEventActive(
  event: PublicEventDateFields,
  now = Date.now(),
): boolean {
  const normalizedStatus = event.status?.trim().toLowerCase();
  if (
    normalizedStatus === 'draft' ||
    normalizedStatus === 'cancelled' ||
    normalizedStatus === 'finished'
  ) {
    return false;
  }

  if (event.endsAt) {
    const endsMs = new Date(event.endsAt).getTime();
    if (!Number.isNaN(endsMs)) {
      return endsMs >= now;
    }
  }

  const rawDate = (event.startsAt ?? event.date ?? event.startDate)?.trim();
  if (!rawDate) return false;

  const todayKey = getSaoPauloDateKey(new Date(now));
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return rawDate >= todayKey;
  }

  const startsMs = new Date(rawDate).getTime();
  if (Number.isNaN(startsMs)) return false;
  if (startsMs >= now) return true;

  return getSaoPauloDateKey(new Date(startsMs)) >= todayKey;
}

/**
 * Timestamp (ms) em que o evento expira para fins de exibição/uso do ingresso:
 * - Usa `endsAt` quando informado.
 * - Sem `endsAt`, expira ao final do dia do evento em America/Sao_Paulo (00:00 do dia seguinte).
 */
export function getEventExpirationMs(event?: PublicEventDateFields | null): number | null {
  if (!event) return null;

  if (event.endsAt) {
    const endsMs = new Date(event.endsAt).getTime();
    if (!Number.isNaN(endsMs)) return endsMs;
  }

  const rawDate = (event.startsAt ?? event.date ?? event.startDate)?.trim();
  if (!rawDate) return null;

  let dayKey: string;
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    dayKey = rawDate;
  } else {
    const startsMs = new Date(rawDate).getTime();
    if (Number.isNaN(startsMs)) return null;
    dayKey = getSaoPauloDateKey(new Date(startsMs));
  }

  const [year, month, day] = dayKey.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const nextDayKey = `${String(next.getUTCFullYear()).padStart(4, '0')}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
  return new Date(`${nextDayKey}T00:00:00.000-03:00`).getTime();
}

/** Indica se o evento já foi encerrado/cancelado ou passou do horário de término. */
export function isEventEnded(
  event?: PublicEventDateFields | null,
  now = Date.now(),
): boolean {
  if (!event) return false;
  const normalizedStatus = event.status?.trim().toLowerCase();
  if (normalizedStatus === 'finished' || normalizedStatus === 'cancelled') {
    return true;
  }
  const expiryMs = getEventExpirationMs(event);
  return expiryMs !== null && now >= expiryMs;
}
