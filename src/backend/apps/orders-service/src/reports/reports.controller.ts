import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ParseObjectIdPipe, Roles, UserRole } from '@passflow/common';
import { OrdersService } from '../orders/orders.service';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('orders/reports')
export class ReportsController {
  //RF-119
  constructor(private readonly ordersService: OrdersService) {}
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Get('events/:eventId')
  salesByEvent(@Param('eventId', ParseObjectIdPipe) eventId: string) {
    return this.ordersService.salesByEvent(eventId);
  }

  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Get('events/:eventId/orders')
  listOrdersByEvent(@Param('eventId', ParseObjectIdPipe) eventId: string) {
    return this.ordersService.listByEvent(eventId);
  }

  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Get('events/:eventId/financial')
  financialAnalyticsByEvent(@Param('eventId', ParseObjectIdPipe) eventId: string) {
    return this.ordersService.financialAnalyticsByEvent(eventId);
  }
}
