import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { CreateOrderPayload, Order } from '@/utils/types/order.type';

/** POST /orders — Checkout: Cria o pedido e gera a URL de pagamento do Stripe Checkout (RF-111). */
export async function createOrderApi(payload: CreateOrderPayload): Promise<Order> {
  const { data } = await api.post<Order>(RoutesApi.ORDERS, payload);
  return data;
}

