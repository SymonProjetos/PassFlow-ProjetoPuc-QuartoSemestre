import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Event } from '@/utils/types/event.type';

/** GET /events/:id — Detalhes e metadados públicos do evento (RF-108 / RF-119). */
export async function getEventApi<T = Event>(eventId: string): Promise<T> {
  const { data } = await api.get<T>(`${RoutesApi.EVENTS}/${encodeURIComponent(eventId)}`);
  return data;
}

