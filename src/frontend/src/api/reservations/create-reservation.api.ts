import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { CreateReservationPayload, Reservation } from '@/utils/types/reservation.type';

/** POST /reservations — Segura as vagas/assentos durante o pagamento (RF-109). */
export async function createReservationApi(payload: CreateReservationPayload): Promise<Reservation> {
  const { data } = await api.post<Reservation>(RoutesApi.RESERVATIONS, payload);
  return data;
}

