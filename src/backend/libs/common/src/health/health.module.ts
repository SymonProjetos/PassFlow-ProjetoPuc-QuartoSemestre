import { Controller, DynamicModule, Get, Inject, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators';

const SERVICE_NAME = 'SERVICE_NAME';

@ApiTags('health')
@Controller('health')
class HealthController {
  constructor(@Inject(SERVICE_NAME) private readonly service: string) {}

  @Public()
  @Get()
  check() {
    return { status: 'ok', service: this.service, timestamp: new Date().toISOString() };
  }
}

/** Expõe GET /api/v1/health — usado pelo gateway e pelo docker compose. */
@Module({})
export class HealthModule {
  static register(serviceName: string): DynamicModule {
    return {
      module: HealthModule,
      controllers: [HealthController],
      providers: [{ provide: SERVICE_NAME, useValue: serviceName }],
    };
  }
}
