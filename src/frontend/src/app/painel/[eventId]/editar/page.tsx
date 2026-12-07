import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { EventWizard } from '../../eventos/novo/EventWizard';

export const metadata: Metadata = { title: 'Atualizar evento' };

export default async function EditEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;

  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <EventWizard eventId={eventId} />
    </RequireRole>
  );
}
