import MockAdapter from 'axios-mock-adapter';
import { api } from '@/lib/axios';
import { getTicketApi } from '../get-ticket.api';
import { listMyTicketsApi } from '../list-my-tickets.api';
import { transferTicketApi } from '../transfer-ticket.api';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import { TicketStatus } from '@/utils/types/ticket.type';

describe('Tickets API (RF-113, RF-114, RF-115)', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(api);
  });

  afterEach(() => {
    mock.restore();
  });

  it('listMyTicketsApi — recupera ingressos da carteira digital', async () => {
    const mockTickets = [
      {
        id: 'tkt1',
        code: 'qrcode-12345678',
        issueKey: 'ord1:0:0',
        orderId: 'ord1',
        userId: 'u1',
        eventId: 'ev1',
        sectorId: 'sec1',
        seatId: null,
        status: TicketStatus.VALID,
        createdAt: '2026-10-30T10:00:00.000Z',
      },
    ];

    mock.onGet(RoutesApi.TICKETS_ME).reply(200, mockTickets);

    const result = await listMyTicketsApi();
    expect(result).toEqual(mockTickets);
  });

  it('transferTicketApi — transfere titularidade do ingresso sanitizando o ID na URL (RF-115)', async () => {
    const payload = { recipientEmail: 'amigo@email.com' };
    const mockUpdatedTicket = {
      id: 'tkt/1',
      code: 'qrcode-novo-9999',
      issueKey: 'ord1:0:0',
      orderId: 'ord1',
      userId: 'u2',
      eventId: 'ev1',
      sectorId: 'sec1',
      seatId: null,
      status: TicketStatus.VALID,
      createdAt: '2026-10-30T10:00:00.000Z',
    };

    mock.onPost(`${RoutesApi.TICKETS}/tkt%2F1/transfer`, payload).reply(200, mockUpdatedTicket);

    const result = await transferTicketApi('tkt/1', payload);
    expect(result.userId).toBe('u2');
    expect(result.code).toBe('qrcode-novo-9999');
  });

  it('getTicketApi — busca detalhes do ingresso sanitizando o ID na URL (RF-114)', async () => {
    const mockTicket = {
      id: 'tkt/esp',
      code: 'a1b2c3d4e5f60718a1b2c3d4e5f60718',
      issueKey: 'ord1:0:0',
      orderId: 'ord1',
      userId: 'u1',
      eventId: 'ev1',
      sectorId: 'sec1',
      seatId: 'B-04',
      status: TicketStatus.VALID,
      createdAt: '2026-10-30T10:00:00.000Z',
    };

    mock.onGet(`${RoutesApi.TICKETS}/tkt%2Fesp`).reply(200, mockTicket);

    const result = await getTicketApi('tkt/esp');
    expect(result).toEqual(mockTicket);
  });
});

