import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { EVENTS, OrderCancelledEvent, OrderPaidEvent } from '@passflow/common';
import { TicketsService } from './tickets.service';

/** Consome `order.paid` do orders-service (fila `tickets_events`). */
@Controller()
export class OrderEventsConsumer {
  constructor(private readonly ticketsService: TicketsService) {}

  @EventPattern(EVENTS.ORDER_PAID)
  onOrderPaid(@Payload() event: OrderPaidEvent) {
    return this.ticketsService.issueForOrder(event);
  }

  //RF-116
  @EventPattern(EVENTS.ORDER_CANCELLED)
  onOrderCancelled(@Payload() event: OrderCancelledEvent) {
    return this.ticketsService.cancelByOrder(event.orderId);
  }
}
