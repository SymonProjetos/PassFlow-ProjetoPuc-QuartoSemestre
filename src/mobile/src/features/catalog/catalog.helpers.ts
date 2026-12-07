import { getSaoPauloDateKey } from '@/features/dashboard/dashboard.helpers';
import type { EventSummary, EventVenue } from '@/services/events';

export const EVENT_CATEGORIES = ['Todos', 'Shows', 'Teatros', 'Festivais', 'Cinemas', 'Gratuitos'] as const;
export type EventCategoryOption = (typeof EVENT_CATEGORIES)[number];

export type EventModeFilter = 'all' | 'seated' | 'sectored' | 'single';

/** Menor preço em centavos entre os setores do evento (ou null se não houver setores). */
export function getStartingPriceCents(event: Pick<EventSummary, 'sectors'>): number | null {
  if (!event.sectors || event.sectors.length === 0) return null;
  return event.sectors.reduce(
    (min, sector) => (sector.priceCents < min ? sector.priceCents : min),
    event.sectors[0].priceCents,
  );
}

/** Rótulo de modalidade exibido nos badges dos cards e detalhes. */
export function getEventModeLabel(
  event: Pick<EventSummary, 'kind' | 'sectors'>,
): 'Lugar marcado' | 'Setor único' | 'Múltiplos setores' {
  if (event.kind === 'seated') return 'Lugar marcado';
  if ((event.sectors?.length ?? 0) <= 1) return 'Setor único';
  return 'Múltiplos setores';
}

/** Cidade/UF resumida para cards e cabeçalhos. */
export function formatEventLocation(venue?: Partial<EventVenue> | null): string {
  if (!venue) return 'Local a definir';
  if (venue.city && venue.state) return `${venue.city}, ${venue.state}`;
  if (venue.city) return venue.city;
  if (venue.name) return venue.name;
  return 'Local a definir';
}

/** Endereço completo do local para a tela de detalhes do evento (RF-108). */
export function formatVenueFullAddress(venue?: Partial<EventVenue> | null): string {
  if (!venue) return 'Local a definir';
  const street = [venue.address, venue.number].filter(Boolean).join(', ');
  const streetWithComplement = [street, venue.complement].filter(Boolean).join(' - ');
  const cityState = [venue.city, venue.state].filter(Boolean).join(', ');
  const cep = venue.cep ? `CEP ${venue.cep}` : '';
  return [venue.name, streetWithComplement, cityState, cep].filter(Boolean).join(' · ') || 'Local a definir';
}

/** Inicial exibida no avatar do cabeçalho da Home. */
export function getUserInitial(name?: string | null): string {
  const first = name?.trim().charAt(0);
  return first ? first.toUpperCase() : 'U';
}

/** Início do dia atual no fuso America/Sao_Paulo em ISO 8601 (UTC). */
export function getStartOfTodaySaoPauloIso(now = Date.now()): string {
  const todayKey = getSaoPauloDateKey(new Date(now));
  return new Date(`${todayKey}T00:00:00.000-03:00`).toISOString();
}

/**
 * Determina se um evento deve aparecer na vitrine pública (exclui rascunhos,
 * cancelados, encerrados e eventos cuja data já passou).
 */
export function isCatalogEventActive(
  event: Pick<EventSummary, 'startsAt' | 'endsAt' | 'status'>,
  now = Date.now(),
): boolean {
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

  const rawStart = event.startsAt?.trim();
  if (!rawStart) return false;

  const todayKey = getSaoPauloDateKey(new Date(now));
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawStart)) {
    return rawStart >= todayKey;
  }

  const startsMs = new Date(rawStart).getTime();
  if (Number.isNaN(startsMs)) return false;
  if (startsMs >= now) return true;

  return getSaoPauloDateKey(new Date(startsMs)) >= todayKey;
}

/** Filtros complementares aplicados no cliente (ativos, gratuitos e modalidade). */
export function filterEventsClientSide(
  events: EventSummary[],
  options: { freeOnly?: boolean; mode?: EventModeFilter; includePast?: boolean; now?: number },
): EventSummary[] {
  const { freeOnly = false, mode = 'all', includePast = false, now = Date.now() } = options;
  return events.filter((event) => {
    if (!includePast && !isCatalogEventActive(event, now)) {
      return false;
    }
    if (freeOnly && getStartingPriceCents(event) !== 0) {
      return false;
    }
    if (mode === 'seated') return event.kind === 'seated';
    if (mode === 'single') return event.kind === 'sectored' && (event.sectors?.length ?? 0) <= 1;
    if (mode === 'sectored') return event.kind === 'sectored' && (event.sectors?.length ?? 0) > 1;
    return true;
  });
}

/** Converte data digitada (DD/MM/AAAA ou AAAA-MM-DD) para ISO 8601. */
export function parseFilterDateToIso(input: string, endOfDay = false): string | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  let year: number;
  let month: number;
  let day: number;

  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  if (brMatch) {
    day = Number(brMatch[1]);
    month = Number(brMatch[2]);
    year = Number(brMatch[3]);
  } else if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    return undefined;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const date = endOfDay
    ? new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
    : new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }

  return date.toISOString();
}
