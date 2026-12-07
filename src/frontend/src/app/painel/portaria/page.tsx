import { RequireRole } from '@/components/RequireRole';
import { GATE_ROLES } from '@/utils/enums/user-role.enum';
import { GatePage } from './GatePage';

export const metadata = { title: 'Portaria e validação de ingressos' };

export default function Page() {
  return (
    <RequireRole roles={GATE_ROLES}>
      <GatePage />
    </RequireRole>
  );
}
