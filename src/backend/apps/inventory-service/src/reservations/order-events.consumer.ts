import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { EVENTS, OrderCancelledEvent, OrderPaidEvent } from '@passflow/common';
import { ReservationsService } from './reservations.service';

/** Consome `order.paid` e `order.cancelled` do orders-service (fila `inventory_events`). */
@Controller()
export class OrderEventsConsumer {
  private readonly logger = new Logger(OrderEventsConsumer.name);

  constructor(private readonly reservationsService: ReservationsService) {}

  @EventPattern(EVENTS.ORDER_PAID)
  async onOrderPaid(@Payload() event: OrderPaidEvent) {
    const changed = await this.reservationsService.confirm(event.reservationId);
    this.logger.log(
      `order.paid → reserva ${event.reservationId} ${changed ? 'confirmada' : 'já processada'}`,
    );
  }

  @EventPattern(EVENTS.ORDER_CANCELLED)
  async onOrderCancelled(@Payload() event: OrderCancelledEvent) {
    await this.reservationsService.release(event.reservationId);
  }
}
