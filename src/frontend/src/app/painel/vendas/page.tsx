import type { Metadata } from 'next';
import { RequireRole } from '@/components/RequireRole';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { SalesManagement } from './SalesManagement';

export const metadata: Metadata = { title: 'Gestão de Vendas' };

export default function SalesManagementPage() {
  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <SalesManagement />
    </RequireRole>
  );
}
