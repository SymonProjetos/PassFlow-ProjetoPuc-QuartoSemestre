import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { FinancialReport } from './FinancialReport';

export const metadata: Metadata = { title: 'Relatórios Financeiros e Operacionais' };

export default function FinancialReportPage() {
  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <FinancialReport />
    </RequireRole>
  );
}
