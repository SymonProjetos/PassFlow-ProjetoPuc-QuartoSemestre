import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsService } from '../notifications/notifications.service';
import { User, UserSchema } from './user.schema';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
  controllers: [UsersController],
  // NotificationsService é provido aqui (e não importado de NotificationsModule) para
  // enviar o e-mail de confirmação da troca sem criar dependência circular — o
  // NotificationsModule já importa o UsersModule. O serviço não tem estado.
  providers: [UsersService, NotificationsService],
  exports: [UsersService],
})
export class UsersModule {}
