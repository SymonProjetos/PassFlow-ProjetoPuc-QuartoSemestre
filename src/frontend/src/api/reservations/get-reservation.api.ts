import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { Reservation } from '@/utils/types/reservation.type';

/** GET /reservations/:id — Usado pelo checkout para consultar status e expiração da reserva (RF-109). */
export async function getReservationApi(reservationId: string): Promise<Reservation> {
  const { data } = await api.get<Reservation>(`${RoutesApi.RESERVATIONS}/${reservationId}`);
  return data;
}

