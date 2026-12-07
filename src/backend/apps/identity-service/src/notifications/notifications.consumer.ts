import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  EventReminderEvent,
  EVENTS,
  EventUpdatedEvent,
  OrderPaidEvent,
  TicketTransferredEvent,
} from '@passflow/common';
import { UsersService } from '../users/users.service';
import { NotificationsService } from './notifications.service';

/**
 * RF-120 — Notificações. Fica no identity-service porque é ele quem conhece o
 * e-mail do usuário. Consome a fila `notifications_events`.
 */
@Controller()
export class NotificationsConsumer {
  private readonly logger = new Logger(NotificationsConsumer.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @EventPattern(EVENTS.ORDER_PAID)
  async onOrderPaid(@Payload() event: OrderPaidEvent) {
    const user = await this.usersService.findById(event.userId);
    if (!user) return;
    if (user.pushToken) {
      await this.notificationsService.sendPushNotification(
        user.pushToken,
        'Compra Confirmada! 🎉',
        `Seu pedido ${event.orderId} foi pago. Ingressos disponíveis no app.`,
      );
    }
    await this.notificationsService.sendEmailNotification(
      user.email,
      'Compra Confirmada! 🎉',
      `Seu pedido ${event.orderId} foi pago e confirmado na nossa plataforma.`,
    );
  }
  @EventPattern(EVENTS.EVENT_REMINDER)
  async handleEventReminder(@Payload() payload: EventReminderEvent) {
    const user = await this.usersService.findById(payload.userId);
    if (!user) return;

    if (user.pushToken) {
      await this.notificationsService.sendPushNotification(
        user.pushToken,
        'Está chegando a hora! ⏰',
        `Não se esqueça do evento ${payload.eventName}. Leve seu ingresso digital!`,
        { eventId: 'algum-id-para-o-app-redirecionar' },
      );
    }
    await this.notificationsService.sendEmailNotification(
      user.email,
      `Lembrete: ${payload.eventName} está chegando! ⏰`,
      `O evento ${payload.eventName} está se aproximando. Não se esqueça de levar seu ingresso digital!`,
    );
  }
  @EventPattern(EVENTS.EVENT_UPDATED)
  async handleEventUpdated(@Payload() payload: EventUpdatedEvent) {
    const user = await this.usersService.findById(payload.userId);
    if (!user) return;

    if (user.pushToken) {
      await this.notificationsService.sendPushNotification(
        user.pushToken,
        'Aviso Importante ⚠️',
        `Houve mudanças no evento ${payload.eventName}: ${payload.changes}`,
      );
    }
    await this.notificationsService.sendEmailNotification(
      user.email,
      `ATENÇÃO: Atualizações sobre ${payload.eventName}`,
      `Aviso Importante! Houve mudanças no evento ${payload.eventName}:\n\n${payload.changes}`,
    );
  }

  @EventPattern(EVENTS.TICKET_TRANSFERRED)
  async onTicketTransferred(@Payload() payload: TicketTransferredEvent) {
    const recipientUser = await this.usersService.findByEmail(payload.recipientEmail);
    if (!recipientUser) return;
    if (recipientUser.pushToken) {
      await this.notificationsService.sendPushNotification(
        recipientUser.pushToken,
        'Novo Ingresso! 🎟️',
        `${payload.senderEmail} transferiu um ingresso para você.`,
      );
    }

    await this.notificationsService.sendEmailNotification(
      recipientUser.email,
      'Você recebeu um ingresso! 🎟️',
      `O usuário ${payload.senderEmail} acabou de transferir um ingresso para você. Acesse o aplicativo do PassFlow e confira na sua carteira digital!`,
    );
  }
}
