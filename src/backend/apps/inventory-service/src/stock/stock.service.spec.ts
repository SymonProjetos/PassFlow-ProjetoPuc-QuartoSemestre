import { ConflictException } from '@nestjs/common';
import { StockService } from './stock.service';

describe('StockService.reserve', () => {
  const sectors = { updateOne: jest.fn(), bulkWrite: jest.fn(), find: jest.fn() };
  const seats = { create: jest.fn(), find: jest.fn() };
  let service: StockService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new StockService(sectors as never, seats as never);
  });

  it('incrementa vagas somente se houver capacidade', async () => {
    sectors.updateOne.mockResolvedValue({ modifiedCount: 1 });

    await service.reserve('event-1', 'reservation-1', {
      sectorId: 'sector-1',
      seatId: null,
      quantity: 2,
    });

    expect(sectors.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'event-1',
        sectorId: 'sector-1',
        kind: { $ne: 'seated' },
        $expr: { $lte: [{ $add: ['$reserved', '$sold', 2, { $size: { $ifNull: ['$blockedSeatCodes', []] } }] }, '$capacity'] },
      }),
      { $inc: { reserved: 2 } },
    );
  });

  it('conflita quando o setor não tem vagas suficientes', async () => {
    sectors.updateOne.mockResolvedValue({ modifiedCount: 0 });

    await expect(
      service.reserve('event-1', 'reservation-1', {
        sectorId: 'sector-1',
        seatId: null,
        quantity: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('conflita quando o assento já está ocupado', async () => {
    sectors.updateOne.mockResolvedValue({ modifiedCount: 1 });
    seats.create.mockRejectedValue({ code: 11000 });

    await expect(
      service.reserve('event-1', 'reservation-1', {
        sectorId: 'sector-1',
        seatId: 'A1',
        quantity: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(sectors.updateOne).toHaveBeenCalledTimes(2);
    expect(sectors.updateOne).toHaveBeenLastCalledWith(
      { eventId: 'event-1', sectorId: 'sector-1', reserved: { $gte: 1 } },
      { $inc: { reserved: -1 } },
    );
  });

  it('exige que o assento pertença ao setor e não esteja bloqueado', async () => {
    sectors.updateOne.mockResolvedValue({ modifiedCount: 1 });
    seats.create.mockResolvedValue({});

    await service.reserve('event-1', 'reservation-1', { sectorId: 'sector-1', seatId: 'A1', quantity: 1 });

    expect(sectors.updateOne).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'seated', seatCodes: 'A1', blockedSeatCodes: { $ne: 'A1' },
    }), { $inc: { reserved: 1 } });
  });

  it('registra o mapa e os bloqueios ao receber a publicação', async () => {
    await service.createForEvent({ eventId: 'event-1', kind: 'seated', sectors: [
      { sectorId: 'sector-1', capacity: 2, seatCodes: ['A1', 'A2'], blockedSeatCodes: ['A2'] },
    ] });
    expect(sectors.bulkWrite).toHaveBeenCalledWith([expect.objectContaining({
      updateOne: expect.objectContaining({
        update: { $setOnInsert: expect.objectContaining({ kind: 'seated', seatCodes: ['A1', 'A2'], blockedSeatCodes: ['A2'] }) },
        upsert: true,
      }),
    })]);
  });

  it('inclui bloqueados e reservados na disponibilidade e desconta ambos', async () => {
    sectors.find.mockResolvedValue([{ sectorId: 'sector-1', capacity: 3, reserved: 1, sold: 0, blockedSeatCodes: ['A2'] }]);
    seats.find.mockReturnValue({ select: jest.fn().mockResolvedValue([{ sectorId: 'sector-1', seatCode: 'A1' }]) });
    await expect(service.availability('event-1')).resolves.toEqual({
      eventId: 'event-1', sectors: [{ sectorId: 'sector-1', capacity: 3, available: 1 }],
      takenSeats: [{ sectorId: 'sector-1', seatCode: 'A2' }, { sectorId: 'sector-1', seatCode: 'A1' }],
    });
  });
});
