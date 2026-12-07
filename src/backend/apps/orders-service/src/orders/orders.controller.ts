import { Body, Controller, Get, Headers, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, ParseObjectIdPipe, Roles, UserRole } from '@passflow/common';
import { Request } from 'express';
import { extractPublicApiOrigin } from '../payments/payment-redirect';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /** POST /api/v1/orders — checkout: cria o pedido e a cobrança (RF-111). */
  @Roles(UserRole.CUSTOMER, UserRole.BOX_OFFICE)
  @Post()
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthUser,
    @Headers('authorization') authorization: string,
    @Req() request?: Request,
  ) {
    return this.ordersService.create(dto, user, authorization, extractPublicApiOrigin(request));
  }

  /** GET /api/v1/orders/me — histórico de compras. */
  @Get('me')
  mine(@CurrentUser() user: AuthUser) {
    return this.ordersService.listByUser(user.id);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.ordersService.findOne(id, user);
  }

  @Post(':id/refund')
  refund(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Headers('authorization') authorization: string,
  ) {
    return this.ordersService.requestRefund(id, user, authorization);
  }
}
