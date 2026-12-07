import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Ticket } from '@/utils/types/ticket.type';

/** GET /tickets/:id — Detalhes do ingresso com o código que gera o QR Code (RF-114). */
export async function getTicketApi(ticketId: string): Promise<Ticket> {
  const { data } = await api.get<Ticket>(
    `${RoutesApi.TICKETS}/${encodeURIComponent(ticketId)}`,
  );
  return data;
}

