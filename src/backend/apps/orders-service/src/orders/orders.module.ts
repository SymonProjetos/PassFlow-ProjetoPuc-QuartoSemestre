import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { MessagingModule, QUEUES } from '@passflow/common';
import { PAYMENT_GATEWAY } from '../payments/payment-gateway';
import { StripePaymentGateway } from '../payments/stripe-payment-gateway';
import { Order, OrderSchema } from './order.schema';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { ReservationEventsConsumer } from './reservation-events.consumer';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
    MessagingModule.register([QUEUES.TICKETS, QUEUES.INVENTORY, QUEUES.NOTIFICATIONS]),
  ],
  controllers: [OrdersController, ReservationEventsConsumer],
  providers: [
    OrdersService,
    StripePaymentGateway,
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService, StripePaymentGateway],
      useFactory: (config: ConfigService, stripeGateway: StripePaymentGateway) => {
        const provider = config.get<string>('PAYMENT_PROVIDER', 'stripe');
        if (provider !== 'stripe')
          throw new Error(`Provedor de pagamento não suportado: ${provider}`);
        return stripeGateway;
      },
    },
  ],
  exports: [OrdersService, MongooseModule, StripePaymentGateway],
})
export class OrdersModule {}
