import { ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const SAO_PAULO_TZ = 'America/Sao_Paulo';

export interface EventDateShape {
  status?: string;
  startsAt?: string | Date | null;
  endsAt?: string | Date | null;
}

/** Chave YYYY-MM-DD no fuso America/Sao_Paulo. */
export function getSaoPauloDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: SAO_PAULO_TZ,
  }).formatToParts(date);

  const lookup = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${lookup('year')}-${lookup('month')}-${lookup('day')}`;
}

/** Início do dia atual em America/Sao_Paulo (00:00:00.000-03:00). */
export function getStartOfTodaySaoPaulo(now = Date.now()): Date {
  const todayKey = getSaoPauloDateKey(new Date(now));
  return new Date(`${todayKey}T00:00:00.000-03:00`);
}

/**
 * Timestamp (ms) em que o evento expira:
 * - Usa `endsAt` quando informado e válido.
 * - Sem `endsAt`, expira às 00:00:00.000-03:00 do dia seguinte em America/Sao_Paulo.
 */
export function getEventExpirationMs(event?: EventDateShape | null): number | null {
  if (!event) return null;

  if (event.endsAt != null) {
    const endsMs = new Date(event.endsAt).getTime();
    if (!Number.isNaN(endsMs)) return endsMs;
  }

  if (event.startsAt == null) return null;

  let dayKey: string;
  if (typeof event.startsAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(event.startsAt.trim())) {
    dayKey = event.startsAt.trim();
  } else {
    const startsMs = new Date(event.startsAt).getTime();
    if (Number.isNaN(startsMs)) return null;
    dayKey = getSaoPauloDateKey(new Date(startsMs));
  }

  const [year, month, day] = dayKey.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const nextDayKey = `${String(next.getUTCFullYear()).padStart(4, '0')}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
  return new Date(`${nextDayKey}T00:00:00.000-03:00`).getTime();
}

/** Indica se o evento já foi encerrado/cancelado ou passou do horário de término. */
export function isEventExpired(event?: EventDateShape | null, now = Date.now()): boolean {
  if (!event) return false;
  const normalizedStatus = event.status?.trim().toLowerCase();
  if (normalizedStatus === 'finished' || normalizedStatus === 'cancelled') {
    return true;
  }
  const expiryMs = getEventExpirationMs(event);
  return expiryMs !== null && now >= expiryMs;
}

@Injectable()
export class EventOperationsClient {
  constructor(private readonly config: ConfigService) {}

  async assertEnabled(eventId: string, operation: 'salesEnabled' | 'checkinEnabled'): Promise<void> {
    const url = this.config.get<string>('CATALOG_SERVICE_URL', 'http://localhost:3002').replace(/\/$/, '');
    let event: {
      status?: string;
      salesEnabled?: boolean;
      checkinEnabled?: boolean;
      startsAt?: string;
      endsAt?: string | null;
    };
    try {
      const response = await fetch(`${url}/api/v1/events/${encodeURIComponent(eventId)}`, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
      event = await response.json() as typeof event;
      if (!event || typeof event !== 'object' || (event[operation] !== undefined && typeof event[operation] !== 'boolean')) throw new Error('Resposta inválida');
    } catch {
      throw new ServiceUnavailableException('Não foi possível consultar os controles do evento');
    }
    if (operation === 'salesEnabled' && event.status !== 'published') throw new ConflictException('Evento indisponível para vendas');
    if (operation === 'checkinEnabled' && (event.status === 'finished' || event.status === 'cancelled')) throw new ConflictException('Check-in indisponível para evento encerrado ou cancelado');
    if (isEventExpired(event)) {
      throw new ConflictException(
        operation === 'salesEnabled'
          ? 'Evento já encerrado para vendas'
          : 'Check-in indisponível para evento já encerrado',
      );
    }
    if (event[operation] === false) throw new ConflictException(operation === 'salesEnabled' ? 'Vendas online desativadas para este evento' : 'Check-in desativado para este evento');
  }
}
