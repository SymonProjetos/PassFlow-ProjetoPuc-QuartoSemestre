import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { authThrottlerOptions } from './auth-throttle';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [UsersModule, NotificationsModule, ThrottlerModule.forRoot(authThrottlerOptions)],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
