import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { NotificationsConsumer } from './notifications.consumer';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [UsersModule],
  controllers: [NotificationsConsumer],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
