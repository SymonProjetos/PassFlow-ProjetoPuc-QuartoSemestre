import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, ParseObjectIdPipe, Roles, UserRole } from '@passflow/common';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsService } from './reservations.service';

@ApiTags('reservations')
@ApiBearerAuth()
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  /** POST /api/v1/reservations — segura as vagas/assentos durante o pagamento (RF-109). */
  @Roles(UserRole.CUSTOMER, UserRole.BOX_OFFICE)
  @Post()
  create(@Body() dto: CreateReservationDto, @CurrentUser() user: AuthUser) {
    return this.reservationsService.create(dto, user);
  }

  /** GET /api/v1/reservations/:id — usado pelo checkout para mostrar o cronômetro. */
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.reservationsService.findOne(id, user);
  }

  /** DELETE /api/v1/reservations/:id — cliente desiste antes de pagar. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.reservationsService.cancel(id, user);
  }
}
