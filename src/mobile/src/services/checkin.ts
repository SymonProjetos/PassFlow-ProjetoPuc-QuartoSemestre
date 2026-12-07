import { apiFetch } from './api';

export type DeniedReason = 'not_found' | 'already_used' | 'cancelled' | 'wrong_event';

export interface ValidatedTicket {
  id: string;
  code: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  usedAt: string | null;
}

/** Resposta de POST /tickets/validate (tickets-service, checkin.service.ts). */
export type ValidationResult =
  | { allowed: true; ticket: ValidatedTicket }
  | { allowed: false; reason: DeniedReason; usedAt?: string | null };

/**
 * POST /tickets/validate (RF-118). O backend marca o ingresso como usado de forma
 * atômica: se dois operadores lerem o mesmo QR ao mesmo tempo, só um é liberado.
 * Sempre responde 200; `allowed` diz se a entrada foi liberada.
 */
export function validateTicket(code: string, eventId?: string) {
  return apiFetch<ValidationResult>('/tickets/validate', {
    method: 'POST',
    body: eventId ? { code, eventId } : { code },
  });
}
