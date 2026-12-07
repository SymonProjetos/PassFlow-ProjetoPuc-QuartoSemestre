import { Module } from '@nestjs/common';
import { TicketsModule } from '../tickets/tickets.module';
import { CheckinController } from './checkin.controller';
import { CheckinService } from './checkin.service';
import { EventOperationsClient } from '@passflow/common';

@Module({
  imports: [TicketsModule],
  controllers: [CheckinController],
  providers: [CheckinService, EventOperationsClient],
})
export class CheckinModule {}
