import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { EventsPanel } from '../EventsPanel';

export const metadata: Metadata = { title: 'Gestão de Eventos' };

export default function EventsPage() {
  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <EventsPanel />
    </RequireRole>
  );
}
