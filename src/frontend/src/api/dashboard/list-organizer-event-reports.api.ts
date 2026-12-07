import { listMyEventsApi } from '@/api/event/list-my-events.api';
import type { EventSummary } from '@/utils/types/event.type';
import { getEventDashboardApi } from './get-event-dashboard.api';
import type { EventDashboardData } from '@/utils/types/dashboard.type';

export interface OrganizerEventReport {
  event: EventSummary;
  dashboard: EventDashboardData | null;
}

export interface OrganizerEventReportsResponse {
  items: OrganizerEventReport[];
  unavailableCount: number;
}

/**
 * Combina a lista de eventos do organizador com o relatório agregado publicado
 * pelo gateway para cada evento. Uma falha individual não apaga os demais dados.
 */
export async function listOrganizerEventReportsApi(): Promise<OrganizerEventReportsResponse> {
  const events = await listMyEventsApi();
  const results = await Promise.all(
    events.map(async (event) => {
      try {
        return { item: { event, dashboard: await getEventDashboardApi(event.id) }, unavailable: false };
      } catch {
        return { item: { event, dashboard: null }, unavailable: true };
      }
    }),
  );

  return {
    items: results.map(({ item }) => item),
    unavailableCount: results.filter(({ unavailable }) => unavailable).length,
  };
}
