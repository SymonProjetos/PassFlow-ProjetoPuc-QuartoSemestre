import { api } from '@/lib/axios';

export type ValidationResult =
  | { allowed: true; ticket: { id?: string; sectorId: string; seatId?: string; usedAt: string } }
  | { allowed: false; reason: 'already_used' | 'not_found' | 'cancelled' | 'wrong_event'; usedAt?: string };

export async function validateTicketApi(code: string, eventId: string): Promise<ValidationResult> {
  const { data } = await api.post<ValidationResult>('/tickets/validate', { code, eventId });
  return data;
}
