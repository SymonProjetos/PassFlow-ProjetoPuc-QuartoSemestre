import { bootstrapService, QUEUES } from '@passflow/common';
import { AppModule } from './app.module';

bootstrapService(AppModule, {
  name: 'tickets-service',
  portEnv: 'TICKETS_PORT',
  defaultPort: 3005,
  consumeQueue: QUEUES.TICKETS,
});
