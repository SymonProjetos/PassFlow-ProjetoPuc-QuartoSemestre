import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonAuthModule, HealthModule, mongoConnection } from '@passflow/common';
import { AuthModule } from './auth/auth.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    mongoConnection('identity_db'),
    CommonAuthModule,
    HealthModule.register('identity-service'),
    UsersModule,
    AuthModule,
    NotificationsModule,
  ],
})
export class AppModule {}
