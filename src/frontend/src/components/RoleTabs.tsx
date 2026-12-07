'use client';

import { UserRole, type SelfRegisterRole } from '@/utils/enums/user-role.enum';
import styles from './RoleTabs.module.css';

const OPTIONS: { role: SelfRegisterRole; label: string }[] = [
  { role: UserRole.CUSTOMER, label: 'Quero Comprar' },
  { role: UserRole.ORGANIZER, label: 'Quero Criar Eventos' },
];

/**
 * Seletor de perfil do cadastro (RF-101): define o `role` do
 * `POST /auth/register`. Perfis de equipe (portaria/bilheteria) e admin não
 * aparecem porque o backend não permite autocadastro.
 */
export function RoleTabs({
  value,
  onChange,
  disabled,
}: {
  value: SelfRegisterRole;
  onChange: (role: SelfRegisterRole) => void;
  disabled?: boolean;
}) {
  return (
    <div className={styles.tabs} role="tablist" aria-label="Tipo de conta">
      {OPTIONS.map(({ role, label }) => (
        <button
          key={role}
          type="button"
          role="tab"
          aria-selected={value === role}
          disabled={disabled}
          className={`${styles.tab} ${value === role ? styles.active : ''}`.trim()}
          onClick={() => onChange(role)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
