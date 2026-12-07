import { bootstrapService, QUEUES } from '@passflow/common';
import { AppModule } from './app.module';

bootstrapService(AppModule, {
  name: 'identity-service',
  portEnv: 'IDENTITY_PORT',
  defaultPort: 3001,
  consumeQueue: QUEUES.NOTIFICATIONS,
});
