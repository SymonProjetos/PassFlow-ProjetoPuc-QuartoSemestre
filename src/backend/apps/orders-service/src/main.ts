import { bootstrapService, QUEUES } from '@passflow/common';
import { AppModule } from './app.module';

bootstrapService(AppModule, {
  name: 'orders-service',
  portEnv: 'ORDERS_PORT',
  defaultPort: 3004,
  consumeQueue: QUEUES.ORDERS,
  rawBody: true,
});
