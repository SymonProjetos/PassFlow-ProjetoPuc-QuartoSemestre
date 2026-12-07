import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { EventSummary } from '@/utils/types/event.type';

/** GET /events/mine — lista os eventos do organizador autenticado (RF-119). */
export async function listMyEventsApi(): Promise<EventSummary[]> {
  const { data } = await api.get<EventSummary[]>(RoutesApi.EVENTS_MINE);
  return data;
}

