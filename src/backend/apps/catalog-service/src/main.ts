import { bootstrapService } from '@passflow/common';
import { AppModule } from './app.module';

bootstrapService(AppModule, {
  name: 'catalog-service',
  portEnv: 'CATALOG_PORT',
  defaultPort: 3002,
});
