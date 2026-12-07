import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Order } from '@/utils/types/order.type';

/** GET /orders/:id — Consulta os dados e status de um pedido. */
export async function getOrderApi(orderId: string): Promise<Order> {
  const { data } = await api.get<Order>(`${RoutesApi.ORDERS}/${orderId}`);
  return data;
}

