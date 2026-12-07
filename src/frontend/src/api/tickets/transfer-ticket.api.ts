import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Ticket, TransferTicketPayload } from '@/utils/types/ticket.type';

/** POST /tickets/:id/transfer — Transfere a titularidade do ingresso para outro usuário (RF-115). */
export async function transferTicketApi(
  ticketId: string,
  payload: TransferTicketPayload,
): Promise<Ticket> {
  const { data } = await api.post<Ticket>(
    `${RoutesApi.TICKETS}/${encodeURIComponent(ticketId)}/transfer`,
    payload,
  );
  return data;
}

