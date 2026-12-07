import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { OrganizerSalesResponse } from '@/utils/types/dashboard.type';

/** GET /dashboard/sales — pedidos consolidados dos eventos do organizador autenticado. */
export async function listOrganizerSalesApi(): Promise<OrganizerSalesResponse> {
  const { data } = await api.get<OrganizerSalesResponse>(RoutesApi.DASHBOARD_SALES);
  return data;
}
