import { API_URL } from '@/config/env';
import { apiFetch, http } from './api';

export type EventStatus = 'draft' | 'published' | 'cancelled' | 'finished';

export interface EventSeat {
  code: string;
  row?: string;
  number?: number;
  accessible?: boolean;
  available?: boolean;
}

export interface EventSector {
  id: string;
  name: string;
  capacity: number;
  priceCents: number;
  seats?: EventSeat[];
  ticketBatches?: { name: string; totalQty: number; variations: { name: string; priceCents: number; maxQty?: number }[] }[];
}

export interface EventVenue {
  name: string;
  city: string;
  address?: string;
  number?: string;
  complement?: string;
  state?: string;
  cep?: string;
}

export interface EventSummary {
  id: string;
  title: string;
  category: string;
  kind: 'seated' | 'sectored';
  startsAt: string;
  endsAt?: string;
  status?: EventStatus;
  salesEnabled?: boolean;
  checkinEnabled?: boolean;
  venue: EventVenue;
  sectors: EventSector[];
  description?: string;
  imageUrl?: string;
}

export interface EventListQuery {
  q?: string;
  category?: string;
  city?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface EventPage {
  items: EventSummary[];
  total: number;
  page: number;
  limit: number;
}

/** Resolve URL relativa de imagem retornada pelo backend contra a base do API Gateway. */
export function resolveEventImageUrl(imageUrl?: string | null): string | null {
  const trimmed = imageUrl?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const base = API_URL.replace(/\/+$/, '');
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  if (base.endsWith('/api/v1') && normalizedPath.startsWith('/api/v1/')) {
    return `${base.slice(0, -'/api/v1'.length)}${normalizedPath}`;
  }

  return `${base}${normalizedPath}`;
}

/** GET /events — catálogo paginado de eventos publicados com filtros opcionais (RF-107). */
export async function searchEvents(query: EventListQuery = {}, signal?: AbortSignal): Promise<EventPage> {
  const params: Record<string, string | number> = {};
  if (query.q?.trim()) params.q = query.q.trim();
  if (query.category?.trim()) params.category = query.category.trim();
  if (query.city?.trim()) params.city = query.city.trim();
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;
  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;

  const { data } = await http.get<EventPage>('/events', { params, signal });
  return {
    items: data.items ?? [],
    total: data.total ?? 0,
    page: data.page ?? query.page ?? 1,
    limit: data.limit ?? query.limit ?? 20,
  };
}

/** GET /events — eventos publicados a partir de `from` (catálogo público, RF-107). */
export async function listPublishedEvents(from: Date): Promise<EventSummary[]> {
  const query = `from=${encodeURIComponent(from.toISOString())}&limit=50`;
  const page = await apiFetch<EventPage>(`/events?${query}`);
  return page.items;
}

/** GET /events/mine — eventos do organizador autenticado (RF-119). */
export function listMyEvents(): Promise<EventSummary[]> {
  return apiFetch<EventSummary[]>('/events/mine');
}

export function updateEventOperations(id: string, controls: { salesEnabled?: boolean; checkinEnabled?: boolean }): Promise<EventSummary> {
  return apiFetch<EventSummary>(`/events/${encodeURIComponent(id)}/operations`, { method: 'PATCH', body: controls });
}

export function finishEvent(id: string): Promise<EventSummary> {
  return apiFetch<EventSummary>(`/events/${encodeURIComponent(id)}/finish`, { method: 'POST' });
}

/** GET /events/:id — detalhes completos do evento (RF-108, portaria e carteira). */
export function getEvent(id: string) {
  return apiFetch<EventSummary>(`/events/${encodeURIComponent(id)}`);
}
