import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, ParseObjectIdPipe } from '@passflow/common';
import { TransferTicketDto } from './dto/transfer-ticket.dto';
import { TicketsService } from './tickets.service';

@ApiTags('tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  /** GET /api/v1/tickets/me — carteira digital (RF-113). */
  @Get('me')
  mine(
    @CurrentUser() user: AuthUser,
    @Query('scope') scope?: 'all' | 'active' | 'past',
  ) {
    return this.ticketsService.listByUser(user.id, scope);
  }

  /** GET /api/v1/tickets/:id — detalhe + código do QR (RF-114). */
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.ticketsService.findOne(id, user);
  }

  /** POST /api/v1/tickets/:id/transfer — repassar para outro usuário (RF-115). */
  @Post(':id/transfer')
  transfer(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: TransferTicketDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ticketsService.transfer(id, dto, user);
  }

  @Get('order/:orderId/can-refund')
  canRefundOrder(@Param('orderId', ParseObjectIdPipe) orderId: string) {
    return this.ticketsService.canRefundOrder(orderId);
  }
}
