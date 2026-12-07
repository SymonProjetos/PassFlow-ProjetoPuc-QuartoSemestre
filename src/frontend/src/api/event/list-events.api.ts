import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

export async function listEventsApi() {
  const { data } = await api.get(RoutesApi.EVENTS);

  if (Array.isArray(data)) {
    return data;
  }

  if (data?.data && Array.isArray(data.data)) {
    return data.data;
  }

  if (data?.events && Array.isArray(data.events)) {
    return data.events;
  }

  if (data?.items && Array.isArray(data.items)) {
    return data.items;
  }

  // Se tudo falhar, retorna array vazio para não quebrar o .map() nas telas
  return [];
}