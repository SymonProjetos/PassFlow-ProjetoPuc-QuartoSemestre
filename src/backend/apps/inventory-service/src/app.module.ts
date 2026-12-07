import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { CommonAuthModule, HealthModule, mongoConnection } from '@passflow/common';
import { ReservationsModule } from './reservations/reservations.module';
import { StockModule } from './stock/stock.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    mongoConnection('inventory_db'),
    CommonAuthModule,
    HealthModule.register('inventory-service'),
    StockModule,
    ReservationsModule,
  ],
})
export class AppModule {}
