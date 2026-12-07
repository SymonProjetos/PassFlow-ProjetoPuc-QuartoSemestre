import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { UserRole } from '@/utils/enums/user-role.enum';
import { EventWizard } from './EventWizard';

export const metadata: Metadata = { title: 'Criar evento' };

export default function NewEventPage() {
  return <RequireRole roles={[UserRole.ORGANIZER]}><EventWizard /></RequireRole>;
}
