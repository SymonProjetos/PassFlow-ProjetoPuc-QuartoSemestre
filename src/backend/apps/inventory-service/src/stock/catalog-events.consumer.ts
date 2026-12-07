import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { EVENTS, EventPublishedEvent } from '@passflow/common';
import { StockService } from './stock.service';

/** Consome `event.published` do catalog-service (fila `inventory_events`). */
@Controller()
export class CatalogEventsConsumer {
  constructor(private readonly stockService: StockService) {}

  @EventPattern(EVENTS.EVENT_PUBLISHED)
  onEventPublished(@Payload() event: EventPublishedEvent) {
    return this.stockService.createForEvent(event);
  }
}
