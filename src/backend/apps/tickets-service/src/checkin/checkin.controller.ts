import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, ParseObjectIdPipe, Roles, UserRole } from '@passflow/common';
import { CheckinService } from './checkin.service';
import { ValidateTicketDto } from './dto/validate-ticket.dto';

@ApiTags('checkin')
@ApiBearerAuth()
@Controller('tickets')
export class CheckinController {
  constructor(private readonly checkinService: CheckinService) {}

  /**
   * POST /api/v1/tickets/validate — leitura do QR na portaria (RF-117/RF-118).
   * Sempre 200; o app usa `allowed` para mostrar verde ou vermelho.
   */
  @Roles(UserRole.GATE_OPERATOR, UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Post('validate')
  @HttpCode(HttpStatus.OK)
  validate(@Body() dto: ValidateTicketDto, @CurrentUser() user: AuthUser) {
    return this.checkinService.validate(dto.code, user, dto.eventId);
  }

  /** GET /api/v1/tickets/reports/events/:eventId — público presente (RF-119). */
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Get('reports/events/:eventId')
  attendance(@Param('eventId', ParseObjectIdPipe) eventId: string) {
    return this.checkinService.attendance(eventId);
  }
}
