import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { EventDashboardData } from '@/utils/types/dashboard.type';

/** GET /dashboard/events/:eventId — vendas + presença agregadas no API Gateway (RF-119). */
export async function getEventDashboardApi(eventId: string): Promise<EventDashboardData> {
  const { data } = await api.get<EventDashboardData>(
    `${RoutesApi.DASHBOARD_EVENTS}/${encodeURIComponent(eventId)}`,
  );
  return data;
}

