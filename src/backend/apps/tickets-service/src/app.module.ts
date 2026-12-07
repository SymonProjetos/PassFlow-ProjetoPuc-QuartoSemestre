import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonAuthModule, HealthModule, mongoConnection } from '@passflow/common';
import { CheckinModule } from './checkin/checkin.module';
import { TicketsModule } from './tickets/tickets.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    mongoConnection('tickets_db'),
    CommonAuthModule,
    HealthModule.register('tickets-service'),
    CheckinModule,
    TicketsModule,
  ],
})
export class AppModule {}
