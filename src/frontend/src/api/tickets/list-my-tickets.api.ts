import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Ticket } from '@/utils/types/ticket.type';

/** GET /tickets/me — Carteira digital com os ingressos do usuário logado (RF-113). */
export async function listMyTicketsApi(): Promise<Ticket[]> {
  const { data } = await api.get<Ticket[]>(RoutesApi.TICKETS_ME);
  return data;
}

