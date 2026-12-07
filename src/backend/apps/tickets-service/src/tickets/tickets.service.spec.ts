import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketStatus } from './ticket.schema';
import { of, throwError } from 'rxjs';

describe('TicketsService', () => {
  let service: TicketsService;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let model: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let httpService: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let configService: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let notificationsClient: any;

  beforeEach(() => {
    model = {
      find: jest.fn(),
      findById: jest.fn(),
      findOneAndUpdate: jest.fn(),
    };
    httpService = {
      get: jest.fn(),
    };
    configService = {
      get: jest.fn((key: string, fallback?: string) => {
        if (key === 'CATALOG_SERVICE_URL') return 'http://catalog-service';
        if (key === 'IDENTITY_SERVICE_URL') return 'http://identity-service';
        return fallback;
      }),
    };
    notificationsClient = {
      emit: jest.fn(),
    };
    service = new TicketsService(
      model as never,
      httpService as never,
      configService as never,
      notificationsClient as never,
    );
  });

  describe('listByUser', () => {
    it('busca somente os ingressos do usuário e ordena pelos mais novos', async () => {
      const tickets = [{ id: 'ticket-1', userId: 'user-1' }];
      const query = { sort: jest.fn().mockResolvedValue(tickets) };
      model.find.mockReturnValue(query);

      await expect(service.listByUser('user-1')).resolves.toBe(tickets);

      expect(model.find).toHaveBeenCalledWith({ userId: 'user-1' });
      expect(query.sort).toHaveBeenCalledWith({ createdAt: -1 });
    });

    it('filtra ingressos ativos e passados conforme horário de término do evento (scope)', async () => {
      const activeTicket = {
        id: 't-active',
        userId: 'user-1',
        eventId: 'ev-future',
        status: TicketStatus.VALID,
      };
      const endedEventTicket = {
        id: 't-ended',
        userId: 'user-1',
        eventId: 'ev-past',
        status: TicketStatus.VALID,
      };
      const usedTicket = {
        id: 't-used',
        userId: 'user-1',
        eventId: 'ev-future',
        status: TicketStatus.USED,
      };

      const query = {
        sort: jest.fn().mockResolvedValue([activeTicket, endedEventTicket, usedTicket]),
      };
      model.find.mockReturnValue(query);

      httpService.get.mockImplementation((url: string) => {
        if (url.endsWith('/ev-future')) {
          return of({
            data: {
              status: 'published',
              startsAt: new Date(Date.now() + 86_400_000).toISOString(),
            },
          });
        }
        return of({
          data: {
            status: 'published',
            startsAt: new Date(Date.now() - 7_200_000).toISOString(),
            endsAt: new Date(Date.now() - 60_000).toISOString(),
          },
        });
      });

      await expect(service.listByUser('user-1', 'active')).resolves.toEqual([activeTicket]);
      await expect(service.listByUser('user-1', 'past')).resolves.toEqual([
        endedEventTicket,
        usedTicket,
      ]);
    });
  });

  describe('transfer (RF-115)', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = { id: 'user-1', role: 'customer' as any, email: 'user@email.com' };
    const validTicket = { _id: 'ticket-1', userId: 'user-1', status: TicketStatus.VALID };

    it('transfere o ingresso com sucesso e gera novo código', async () => {
      model.findById.mockResolvedValue(validTicket);
      httpService.get.mockReturnValue(of({ data: { id: 'user-2', email: 'dest@email.com' } }));
      model.findOneAndUpdate.mockResolvedValue({
        ...validTicket,
        userId: 'user-2',
        code: 'novo-codigo',
      });

      const result = await service.transfer('ticket-1', { recipientEmail: 'dest@email.com' }, user);

      expect(httpService.get).toHaveBeenCalledWith(
        'http://identity-service/api/v1/users/by-email/dest@email.com',
      );
      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'ticket-1', userId: 'user-1' },
        { $set: { userId: 'user-2', code: expect.any(String) } },
        { new: true },
      );

      expect(notificationsClient.emit).toHaveBeenCalledWith('ticket.transferred', {
        ticketId: 'ticket-1',
        senderEmail: user.email,
        recipientEmail: 'dest@email.com',
      });

      expect(result.userId).toBe('user-2');
    });

    it('não permite transferir se o ingresso não for VALID', async () => {
      model.findById.mockResolvedValue({ ...validTicket, status: TicketStatus.USED });

      await expect(
        service.transfer('ticket-1', { recipientEmail: 'dest@email.com' }, user),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('retorna NotFound se o destinatário não existir', async () => {
      model.findById.mockResolvedValue(validTicket);
      httpService.get.mockReturnValue(throwError(() => ({ response: { status: 404 } })));

      await expect(
        service.transfer('ticket-1', { recipientEmail: 'nao-existe@email.com' }, user),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('impede a transferência para si mesmo', async () => {
      model.findById.mockResolvedValue(validTicket);
      httpService.get.mockReturnValue(of({ data: { id: 'user-1', email: 'user@email.com' } }));

      await expect(
        service.transfer('ticket-1', { recipientEmail: 'user@email.com' }, user),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('impede transferir ingresso de evento já encerrado', async () => {
      model.findById.mockResolvedValue({
        ...validTicket,
        eventId: 'ev-past',
      });
      httpService.get.mockImplementation((url: string) => {
        if (url.includes('/events/ev-past')) {
          return of({
            data: {
              status: 'published',
              startsAt: new Date(Date.now() - 7_200_000).toISOString(),
              endsAt: new Date(Date.now() - 60_000).toISOString(),
            },
          });
        }
        return of({ data: { id: 'user-2', email: 'dest@email.com' } });
      });

      await expect(
        service.transfer('ticket-1', { recipientEmail: 'dest@email.com' }, user),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(httpService.get).not.toHaveBeenCalledWith(
        expect.stringContaining('/users/by-email/'),
      );
    });
  });
});
