import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ParseObjectIdPipe, Public } from '@passflow/common';
import { StockService } from './stock.service';

@ApiTags('inventory')
@Controller('inventory')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  /** GET /api/v1/inventory/events/:eventId — vagas por setor e assentos ocupados (RF-108). */
  @Public()
  @Get('events/:eventId')
  availability(@Param('eventId', ParseObjectIdPipe) eventId: string) {
    return this.stockService.availability(eventId);
  }
}
