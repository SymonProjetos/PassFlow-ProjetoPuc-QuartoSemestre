import { api } from '@/lib/axios';

/** Dados usados exclusivamente pelo seletor e pelo resultado da portaria. */
export interface GateEvent {
  id: string;
  title: string;
  sectors: { id: string; name: string }[];
}

interface EventPage {
  items: GateEvent[];
  total: number;
  page: number;
  limit: number;
}

/** O catálogo público retorna uma página, não um array. Percorre todas as páginas. */
export async function listGateEventsApi(signal?: AbortSignal): Promise<GateEvent[]> {
  const events = new Map<string, GateEvent>();
  let page = 1;
  let totalPages = 1;

  do {
    const { data } = await api.get<EventPage>('/events', {
      params: { page, limit: 100 }, signal,
    });
    if (!Array.isArray(data.items) || !Number.isInteger(data.total) || data.total < 0 ||
        !Number.isInteger(data.limit) || data.limit <= 0 || data.page !== page) {
      throw new Error('Resposta inválida do catálogo de eventos.');
    }
    totalPages = Math.ceil(data.total / data.limit);
    if (data.items.length === 0 && page <= totalPages) {
      throw new Error('Página incompleta do catálogo de eventos.');
    }
    for (const event of data.items) events.set(event.id, event);
    page += 1;
  } while (page <= totalPages);

  return [...events.values()];
}
