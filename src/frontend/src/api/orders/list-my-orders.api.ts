import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Order } from '@/utils/types/order.type';

/** GET /orders/me — Histórico de compras do usuário autenticado (RF-113 / RF-116). */
export async function listMyOrdersApi(): Promise<Order[]> {
  const { data } = await api.get<Order[]>(RoutesApi.ORDERS_ME);
  return data;
}

