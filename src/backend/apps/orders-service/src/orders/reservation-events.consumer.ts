import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { EVENTS, ReservationExpiredEvent } from '@passflow/common';
import { OrdersService } from './orders.service';

/** Consome `reservation.expired` do inventory-service (fila `orders_events`). */
@Controller()
export class ReservationEventsConsumer {
  constructor(private readonly ordersService: OrdersService) {}

  @EventPattern(EVENTS.RESERVATION_EXPIRED)
  onReservationExpired(@Payload() event: ReservationExpiredEvent) {
    return this.ordersService.cancelByReservation(event.reservationId);
  }
}
