import { bootstrapService, QUEUES } from '@passflow/common';
import { AppModule } from './app.module';

bootstrapService(AppModule, {
  name: 'inventory-service',
  portEnv: 'INVENTORY_PORT',
  defaultPort: 3003,
  consumeQueue: QUEUES.INVENTORY,
});
