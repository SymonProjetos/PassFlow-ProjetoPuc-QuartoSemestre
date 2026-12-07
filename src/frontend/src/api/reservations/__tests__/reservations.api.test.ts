import MockAdapter from 'axios-mock-adapter';
import { api } from '@/lib/axios';
import { cancelReservationApi } from '../cancel-reservation.api';
import { createReservationApi } from '../create-reservation.api';
import { getReservationApi } from '../get-reservation.api';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import { ReservationStatus } from '@/utils/types/reservation.type';

describe('Reservations API (RF-109)', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(api);
  });

  afterEach(() => {
    mock.restore();
  });

  it('createReservationApi — cria reserva temporária de lugares', async () => {
    const payload = {
      eventId: 'ev1',
      items: [{ sectorId: 'sec1', quantity: 2 }],
    };

    const mockResponse = {
      id: 'res123',
      userId: 'u1',
      eventId: 'ev1',
      status: ReservationStatus.PENDING,
      expiresAt: '2026-10-30T16:00:00.000Z',
      items: [{ sectorId: 'sec1', seatId: null, quantity: 2 }],
      createdAt: '2026-10-30T15:30:00.000Z',
    };

    mock.onPost(RoutesApi.RESERVATIONS).reply(201, mockResponse);

    const result = await createReservationApi(payload);
    expect(result).toEqual(mockResponse);
    expect(mock.history.post[0].data).toBe(JSON.stringify(payload));
  });

  it('getReservationApi — consulta reserva ativa com prazo de expiração', async () => {
    const mockResponse = {
      id: 'res123',
      userId: 'u1',
      eventId: 'ev1',
      status: ReservationStatus.PENDING,
      expiresAt: '2026-10-30T16:00:00.000Z',
      items: [{ sectorId: 'sec1', seatId: null, quantity: 2 }],
      createdAt: '2026-10-30T15:30:00.000Z',
    };

    mock.onGet(`${RoutesApi.RESERVATIONS}/res123`).reply(200, mockResponse);

    const result = await getReservationApi('res123');
    expect(result).toEqual(mockResponse);
  });

  it('cancelReservationApi — cancela e libera reserva no backend', async () => {
    mock.onDelete(`${RoutesApi.RESERVATIONS}/res123`).reply(204);

    await expect(cancelReservationApi('res123')).resolves.toBeUndefined();
    expect(mock.history.delete.length).toBe(1);
  });
});

