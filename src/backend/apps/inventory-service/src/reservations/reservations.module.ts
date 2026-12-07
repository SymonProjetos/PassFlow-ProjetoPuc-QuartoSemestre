import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventOperationsClient, MessagingModule, QUEUES } from '@passflow/common';
import { StockModule } from '../stock/stock.module';
import { OrderEventsConsumer } from './order-events.consumer';
import { Reservation, ReservationSchema } from './reservation.schema';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Reservation.name, schema: ReservationSchema }]),
    MessagingModule.register([QUEUES.ORDERS]),
    StockModule,
  ],
  controllers: [ReservationsController, OrderEventsConsumer],
  providers: [ReservationsService, EventOperationsClient],
})
export class ReservationsModule {}
