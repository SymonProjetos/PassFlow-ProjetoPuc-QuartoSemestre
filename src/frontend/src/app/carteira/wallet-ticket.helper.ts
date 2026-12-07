import type { EventSummary } from '@/utils/types/event.type';
import type { Ticket } from '@/utils/types/ticket.type';

export interface TicketGroup {
  key: string;
  eventId: string;
  sectorId: string;
  event?: EventSummary;
  sectorName: string;
  tickets: Ticket[];
  isActive: boolean;
}

const monthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
  timeZone: 'America/Sao_Paulo',
});

const dayFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

const yearFormatter = new Intl.DateTimeFormat('pt-BR', {
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

const modalDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

export function parseSeatCode(seatId?: string | null): { row: string; number: string } | null {
  if (!seatId) return null;
  const match = /^([A-Za-z]+)[-\s]?(\d+)$/.exec(seatId.trim());
  if (!match) return null;
  return { row: match[1].toUpperCase(), number: match[2] };
}

export function formatSeatNumbers(numbers: string[]): string {
  const sorted = [...numbers].sort((left, right) => {
    const leftNum = Number(left);
    const rightNum = Number(right);
    if (Number.isFinite(leftNum) && Number.isFinite(rightNum)) {
      return leftNum - rightNum;
    }
    return left.localeCompare(right, 'pt-BR');
  });

  if (sorted.length === 0) return '';
  if (sorted.length === 1) return `Nº ${sorted[0]}`;
  const head = sorted.slice(0, -1).join(', ');
  const tail = sorted[sorted.length - 1];
  return `Nº ${head} e ${tail}`;
}

export function getGroupLocationInfo(group: TicketGroup): { label: string; value: string } {
  const seatIds = group.tickets.map((ticket) => ticket.seatId?.trim() ?? '');
  const allHaveSeat = seatIds.length > 0 && seatIds.every(Boolean);

  if (allHaveSeat) {
    const parsed = seatIds.map((seatId) => parseSeatCode(seatId));
    if (parsed.every((item): item is { row: string; number: string } => item !== null)) {
      const firstRow = parsed[0].row;
      if (parsed.every((item) => item.row === firstRow)) {
        return {
          label: `FILA ${firstRow}`,
          value: formatSeatNumbers(parsed.map((item) => item.number)),
        };
      }
    }

    return {
      label: group.tickets.length === 1 ? 'ASSENTO' : 'ASSENTOS',
      value: seatIds.join(', '),
    };
  }

  return {
    label: 'SETOR',
    value: group.sectorName,
  };
}

export function getTicketOptionLabel(ticket: Ticket, sectorName: string, index: number): string {
  const seatId = ticket.seatId?.trim();
  if (seatId) {
    const parsed = parseSeatCode(seatId);
    if (parsed) {
      return `FILA ${parsed.row} - Nº ${parsed.number}`;
    }
    return `${sectorName} - ${seatId}`;
  }
  return `${sectorName} · Ingresso ${index + 1}`;
}

export function formatTicketCode(code: string): string {
  const cleaned = code.replace(/[\s-]+/g, '').toUpperCase();
  if (!cleaned) return '—';
  return cleaned.match(/.{1,4}/g)?.join(' - ') ?? cleaned;
}

export function getDateStubParts(iso?: string): {
  month: string;
  day: string;
  year: string;
  time: string;
} {
  if (!iso) {
    return { month: '---', day: '--', year: '----', time: '--:--' };
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { month: '---', day: '--', year: '----', time: '--:--' };
  }

  const month = monthFormatter.format(date).replaceAll('.', '').trim().toUpperCase();
  const day = dayFormatter.format(date);
  const year = yearFormatter.format(date);
  const time = timeFormatter.format(date);

  return { month, day, year, time };
}

export function formatModalEventDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return modalDateFormatter.format(date).replaceAll('.', '');
}

export function groupTickets(
  tickets: Ticket[],
  eventsById: Record<string, EventSummary>,
  isActive: boolean,
): TicketGroup[] {
  const groupsMap = new Map<string, TicketGroup>();

  for (const ticket of tickets) {
    const key = isActive
      ? `${ticket.eventId}::${ticket.sectorId}`
      : `${ticket.eventId}::${ticket.sectorId}::${ticket.status}`;

    const existing = groupsMap.get(key);
    if (existing) {
      existing.tickets.push(ticket);
      continue;
    }

    const event = eventsById[ticket.eventId];
    const sectorName =
      event?.sectors?.find((sector) => sector.id === ticket.sectorId)?.name ?? ticket.sectorId;

    groupsMap.set(key, {
      key,
      eventId: ticket.eventId,
      sectorId: ticket.sectorId,
      event,
      sectorName,
      tickets: [ticket],
      isActive,
    });
  }

  return Array.from(groupsMap.values());
}
