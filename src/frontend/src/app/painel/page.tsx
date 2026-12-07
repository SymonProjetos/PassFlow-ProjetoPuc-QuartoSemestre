import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { ExecutiveReport } from './ExecutiveReport';

export const metadata: Metadata = { title: 'Dashboard Executivo' };

export default function PainelPage() {
  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <ExecutiveReport />
    </RequireRole>
  );
}

