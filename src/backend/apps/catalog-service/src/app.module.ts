import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonAuthModule, HealthModule, mongoConnection } from '@passflow/common';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    mongoConnection('catalog_db'),
    CommonAuthModule,
    HealthModule.register('catalog-service'),
    EventsModule,
  ],
})
export class AppModule {}
