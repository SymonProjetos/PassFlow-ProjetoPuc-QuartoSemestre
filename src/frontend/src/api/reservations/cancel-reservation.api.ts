import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';

/** DELETE /reservations/:id — Libera a reserva antes do pagamento (RF-109). */
export async function cancelReservationApi(reservationId: string): Promise<void> {
  await api.delete(`${RoutesApi.RESERVATIONS}/${reservationId}`);
}

