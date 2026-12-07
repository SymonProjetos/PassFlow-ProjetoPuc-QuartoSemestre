import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { EventDetails } from './EventDetails';

export const metadata: Metadata = { title: 'Detalhes do evento' };

export default async function EventDetailsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <RequireRole roles={ORGANIZER_ROLES}><EventDetails eventId={eventId} /></RequireRole>;
}
