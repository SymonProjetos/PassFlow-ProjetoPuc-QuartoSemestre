import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { EventDashboard } from './EventDashboard';

export const metadata: Metadata = { title: 'Indicadores do evento' };

export default async function EventDashboardPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <EventDashboard eventId={eventId} />
    </RequireRole>
  );
}

