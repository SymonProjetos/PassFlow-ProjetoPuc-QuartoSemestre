import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonAuthModule, HealthModule, mongoConnection } from '@passflow/common';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { ReportsController } from './reports/reports.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    mongoConnection('orders_db'),
    CommonAuthModule,
    HealthModule.register('orders-service'),
    OrdersModule,
    PaymentsModule,
  ],
  controllers: [ReportsController],
})
export class AppModule {}
