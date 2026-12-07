import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { AuthUser, EventOperationsClient } from '@passflow/common';
import { FilterQuery, Model } from 'mongoose';
import { Ticket, TicketDocument, TicketStatus } from '../tickets/ticket.schema';

export type ValidationResult =
  | { allowed: true; ticket: TicketDocument }
  | {
      allowed: false;
      reason: 'not_found' | 'already_used' | 'cancelled' | 'wrong_event';
      usedAt?: Date | null;
    };

@Injectable()
export class CheckinService {
  constructor(@InjectModel(Ticket.name) private readonly tickets: Model<Ticket>, private readonly eventOperations: EventOperationsClient) {}

  /**
   * Validação na portaria (RF-117/RF-118). findOneAndUpdate é atômico: se dois
   * operadores lerem o mesmo QR ao mesmo tempo, só um recebe "allowed".
   */
  async validate(code: string, operator: AuthUser, eventId?: string): Promise<ValidationResult> {
    const existing = await this.tickets.findOne({ code });
    if (!existing) return { allowed: false, reason: 'not_found' };
    if (eventId && existing.eventId !== eventId) return { allowed: false, reason: 'wrong_event' };
    await this.eventOperations.assertEnabled(existing.eventId, 'checkinEnabled');
    const filter: FilterQuery<Ticket> = { code, status: TicketStatus.VALID };
    if (eventId) filter.eventId = eventId;

    const ticket = await this.tickets.findOneAndUpdate(
      filter,
      { status: TicketStatus.USED, usedAt: new Date(), validatedBy: operator.id },
      { new: true },
    );
    if (ticket) return { allowed: true, ticket };

    const current = await this.tickets.findOne({ code });
    if (!current) return { allowed: false, reason: 'not_found' };
    if (current.status === TicketStatus.CANCELLED) return { allowed: false, reason: 'cancelled' };
    return { allowed: false, reason: 'already_used', usedAt: current.usedAt };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async attendance(eventId: string): Promise<any> {
    const filter = { eventId, status: { $ne: TicketStatus.CANCELLED } };

    const [issued, checkedIn, timeseries, bySector, recentCheckinDocs] = await Promise.all([
      this.tickets.countDocuments(filter),
      this.tickets.countDocuments({ ...filter, status: TicketStatus.USED }),
      this.tickets.aggregate([
        { $match: { eventId, status: TicketStatus.USED } },

        {
          $group: {
            _id: {
              $dateTrunc: { date: '$usedAt', unit: 'hour' },
            },
            count: { $sum: 1 },
          },
        },

        { $sort: { _id: 1 } },

        {
          $project: {
            _id: 0,
            time: '$_id',
            count: 1,
          },
        },
      ]),
      this.tickets.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$sectorId',
            issued: { $sum: 1 },
            checkedIn: {
              $sum: {
                $cond: [{ $eq: ['$status', TicketStatus.USED] }, 1, 0],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            sectorId: '$_id',
            issued: 1,
            checkedIn: 1,
          },
        },
      ]),
      this.tickets
        .find({ eventId, status: TicketStatus.USED, usedAt: { $ne: null } })
        .sort({ usedAt: -1 })
        .limit(10),
    ]);

    const occupancyRate = issued > 0 ? (checkedIn / issued) * 100 : 0;
    const recentCheckins = recentCheckinDocs.map((ticket) => ({
      id: ticket.id,
      userId: ticket.userId,
      sectorId: ticket.sectorId,
      seatId: ticket.seatId ?? null,
      usedAt: ticket.usedAt,
      validatedBy: ticket.validatedBy ?? null,
    }));

    return {
      issued,
      checkedIn,
      occupancyRate,
      timeseries,
      bySector,
      recentCheckins,
    };
  }
}
