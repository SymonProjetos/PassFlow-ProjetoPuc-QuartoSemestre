import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { AuthUser, EventOperationsClient, QUEUES, UserRole } from '@passflow/common';
import { StockService } from '../stock/stock.service';
import { Reservation } from './reservation.schema';
import { ReservationsService } from './reservations.service';

describe('ReservationsService.create', () => {
  let service: ReservationsService;
  const reservations = { create: jest.fn(), updateOne: jest.fn() };
  const stockService = { reserve: jest.fn(), release: jest.fn() };
  const operations = { assertEnabled: jest.fn() };
  const user: AuthUser = { id: 'user-1', email: 'user@test.com', role: UserRole.CUSTOMER };
  const dto = {
    eventId: '507f1f77bcf86cd799439011',
    items: [{ sectorId: '507f1f77bcf86cd799439012', quantity: 2 }],
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReservationsService,
        { provide: getModelToken(Reservation.name), useValue: reservations },
        { provide: StockService, useValue: stockService },
        { provide: EventOperationsClient, useValue: operations },
        { provide: QUEUES.ORDERS, useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(ReservationsService);
  });

  it('cria reserva pendente com vencimento e reserva as vagas', async () => {
    const created = {
      id: 'reservation-1',
      items: [{ sectorId: dto.items[0].sectorId, seatId: null, quantity: 2 }],
    };
    reservations.create.mockResolvedValue(created);
    const before = Date.now();

    await expect(service.create(dto, user)).resolves.toBe(created);

    const saved = reservations.create.mock.calls[0][0];
    expect(saved).toMatchObject({
      userId: user.id,
      eventId: dto.eventId,
      status: 'pending',
      items: [{ ...dto.items[0], seatId: null }],
    });
    expect(saved.expiresAt.getTime()).toBeGreaterThan(before);
    expect(stockService.reserve).toHaveBeenCalledWith(dto.eventId, created.id, {
      ...dto.items[0],
      seatId: null,
    });
  });

  it('libera os itens já reservados se um item posterior falhar', async () => {
    const items = [
      { sectorId: 'sector-1', seatId: null, quantity: 1 },
      { sectorId: 'sector-2', seatId: null, quantity: 1 },
    ];
    const created = { id: 'reservation-2', items };
    const failure = new ConflictException('setor esgotado');
    reservations.create.mockResolvedValue(created);
    reservations.updateOne.mockResolvedValue({ modifiedCount: 1 });
    stockService.reserve.mockResolvedValueOnce(undefined).mockRejectedValueOnce(failure);

    await expect(
      service.create({ ...dto, items: items.map(({ seatId: _seatId, ...item }) => item) }, user),
    ).rejects.toBe(failure);

    expect(reservations.updateOne).toHaveBeenCalledWith(
      { _id: created.id, status: 'pending' },
      { status: 'released' },
    );
    expect(stockService.release).toHaveBeenCalledWith(dto.eventId, created.id, [items[0]]);
  });

  it('rejeita quantidade maior que um para assento marcado', async () => {
    await expect(
      service.create({ ...dto, items: [{ ...dto.items[0], seatId: 'A1', quantity: 2 }] }, user),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(reservations.create).not.toHaveBeenCalled();
  });

  it('não cria reserva quando as vendas estão desativadas', async () => {
    operations.assertEnabled.mockRejectedValue(new ConflictException('Vendas desativadas'));
    await expect(service.create(dto, user)).rejects.toBeInstanceOf(ConflictException);
    expect(reservations.create).not.toHaveBeenCalled();
  });
});
