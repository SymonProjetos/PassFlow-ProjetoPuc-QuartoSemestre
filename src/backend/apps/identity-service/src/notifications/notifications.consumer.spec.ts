import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsConsumer } from './notifications.consumer';
import { UsersService } from '../users/users.service';
import { NotificationsService } from './notifications.service';
import { OrderPaidEvent } from '@passflow/common';

describe('NotificationsConsumer (RF-120)', () => {
  let consumer: NotificationsConsumer;

  const mockUsersService = {
    findById: jest.fn(),
  };

  const mockNotificationsService = {
    sendPushNotification: jest.fn(),
    sendEmailNotification: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsConsumer],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: NotificationsService,
          useValue: mockNotificationsService,
        },
      ],
    }).compile();

    consumer = module.get<NotificationsConsumer>(NotificationsConsumer);
  });

  describe('onOrderPaid', () => {
    it('deve enviar email e push notification se o usuário tiver token', async () => {
      const event: OrderPaidEvent = {
        orderId: 'pedido_123',
        userId: 'user_1',
        reservationId: 'res_1',
        items: [],
        paidAt: new Date().toISOString(),
      };
      mockUsersService.findById.mockResolvedValue({
        id: 'user_1',
        email: 'teste@email.com',
        pushToken: 'token-expo-123',
      });

      await consumer.onOrderPaid(event);

      expect(mockUsersService.findById).toHaveBeenCalledWith('user_1');
      expect(mockNotificationsService.sendPushNotification).toHaveBeenCalledWith(
        'token-expo-123',
        expect.any(String),
        expect.any(String),
      );
      expect(mockNotificationsService.sendEmailNotification).toHaveBeenCalledWith(
        'teste@email.com',
        expect.any(String),
        expect.any(String),
      );
    });

    it('deve apenas enviar email se o usuário não tiver pushToken', async () => {
      const event: OrderPaidEvent = {
        orderId: 'pedido_123',
        userId: 'user_1',
        reservationId: 'res_1',
        items: [],
        paidAt: new Date().toISOString(),
      };
      mockUsersService.findById.mockResolvedValue({
        id: 'user_1',
        email: 'teste@email.com',
        pushToken: null,
      });

      await consumer.onOrderPaid(event);

      expect(mockNotificationsService.sendPushNotification).not.toHaveBeenCalled();
      expect(mockNotificationsService.sendEmailNotification).toHaveBeenCalledWith(
        'teste@email.com',
        expect.any(String),
        expect.any(String),
      );
    });
  });
});
