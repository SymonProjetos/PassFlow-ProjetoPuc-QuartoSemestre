import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { OrderEventsConsumer } from './order-events.consumer';
import { Ticket, TicketSchema } from './ticket.schema';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { MessagingModule, QUEUES } from '@passflow/common';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Ticket.name, schema: TicketSchema }]),
    HttpModule,
    ConfigModule,
    MessagingModule.register([QUEUES.NOTIFICATIONS]),
  ],
  controllers: [TicketsController, OrderEventsConsumer],
  providers: [TicketsService],
  exports: [MongooseModule],
})
export class TicketsModule {}
