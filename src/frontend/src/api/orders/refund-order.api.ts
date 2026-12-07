import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Order } from '@/utils/types/order.type';

/** POST /orders/:id/refund — Solicita o cancelamento e reembolso da compra (RF-116). */
export async function refundOrderApi(orderId: string): Promise<Order> {
  const { data } = await api.post<Order>(
    `${RoutesApi.ORDERS}/${encodeURIComponent(orderId)}/refund`,
  );
  return data;
}

