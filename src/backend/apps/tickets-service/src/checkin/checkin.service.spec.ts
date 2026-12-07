import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { AuthUser, EventOperationsClient, UserRole } from '@passflow/common';
import { ConflictException } from '@nestjs/common';
import { Ticket, TicketStatus } from '../tickets/ticket.schema';
import { CheckinService } from './checkin.service';

describe('CheckinService.validate', () => {
  let service: CheckinService;
  const model = {
    findOneAndUpdate: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    aggregate: jest.fn(),
  };
  const operator: AuthUser = { id: 'op-1', email: 'op@passflow.com', role: UserRole.GATE_OPERATOR };
  const operations = { assertEnabled: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CheckinService, { provide: getModelToken(Ticket.name), useValue: model }, { provide: EventOperationsClient, useValue: operations }],
    }).compile();
    service = moduleRef.get(CheckinService);
  });

  it('libera ingresso válido na primeira leitura', async () => {
    model.findOne.mockResolvedValue({ code: 'abc', eventId: 'event-1', status: TicketStatus.VALID });
    model.findOneAndUpdate.mockResolvedValue({ code: 'abc', status: TicketStatus.USED });
    await expect(service.validate('abc', operator)).resolves.toMatchObject({ allowed: true });
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { code: 'abc', status: TicketStatus.VALID },
      expect.objectContaining({ status: TicketStatus.USED, validatedBy: 'op-1' }),
      { new: true },
    );
  });

  it('bloqueia ingresso já utilizado', async () => {
    const usedAt = new Date();
    model.findOneAndUpdate.mockResolvedValue(null);
    model.findOne.mockResolvedValue({ code: 'abc', eventId: 'event-1', status: TicketStatus.USED, usedAt });
    await expect(service.validate('abc', operator)).resolves.toEqual({
      allowed: false,
      reason: 'already_used',
      usedAt,
    });
  });

  it('bloqueia código inexistente', async () => {
    model.findOneAndUpdate.mockResolvedValue(null);
    model.findOne.mockResolvedValue(null);
    await expect(service.validate('nope', operator)).resolves.toEqual({
      allowed: false,
      reason: 'not_found',
    });
  });

  it('bloqueia ingresso de outro evento', async () => {
    model.findOneAndUpdate.mockResolvedValue(null);
    model.findOne.mockResolvedValue({
      code: 'abc',
      eventId: 'evento-A',
      status: TicketStatus.VALID,
    });
    await expect(service.validate('abc', operator, 'evento-B')).resolves.toMatchObject({
      allowed: false,
      reason: 'wrong_event',
    });
  });

  it('não registra entrada quando o check-in está desativado', async () => {
    model.findOne.mockResolvedValue({ code: 'abc', eventId: 'event-1', status: TicketStatus.VALID });
    operations.assertEnabled.mockRejectedValue(new ConflictException('Check-in desativado'));
    await expect(service.validate('abc', operator)).rejects.toBeInstanceOf(ConflictException);
    expect(model.findOneAndUpdate).not.toHaveBeenCalled();
  });

  describe('attendance (RF-119)', () => {
    it('deve retornar os totais e calcular a taxa de ocupação corretamente', async () => {
      model.countDocuments.mockResolvedValueOnce(100);
      model.countDocuments.mockResolvedValueOnce(50);

      const expectedTimeseries = [{ time: new Date(), count: 50 }];
      const expectedBySector = [{ sectorId: 'sec-1', issued: 100, checkedIn: 50 }];
      const usedAt = new Date('2026-11-25T19:00:00.000Z');
      model.aggregate
        .mockResolvedValueOnce(expectedTimeseries)
        .mockResolvedValueOnce(expectedBySector);
      model.find.mockReturnValueOnce({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([
            {
              id: 't-1',
              userId: 'u-1',
              sectorId: 'sec-1',
              seatId: null,
              usedAt,
              validatedBy: 'op-1',
            },
          ]),
        }),
      });

      const result = await service.attendance('event-1');

      expect(result).toEqual({
        issued: 100,
        checkedIn: 50,
        occupancyRate: 50,
        timeseries: expectedTimeseries,
        bySector: expectedBySector,
        recentCheckins: [
          {
            id: 't-1',
            userId: 'u-1',
            sectorId: 'sec-1',
            seatId: null,
            usedAt,
            validatedBy: 'op-1',
          },
        ],
      });

      expect(model.aggregate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ $match: { eventId: 'event-1', status: TicketStatus.USED } }),
        ]),
      );
    });

    it('deve lidar com evento sem ingressos (evitar divisão por zero)', async () => {
      model.countDocuments.mockResolvedValueOnce(0);
      model.countDocuments.mockResolvedValueOnce(0);
      model.aggregate.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
      model.find.mockReturnValueOnce({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([]),
        }),
      });

      const result = await service.attendance('event-empty');

      expect(result.occupancyRate).toBe(0);
      expect(result.bySector).toEqual([]);
      expect(result.recentCheckins).toEqual([]);
    });
  });
});
