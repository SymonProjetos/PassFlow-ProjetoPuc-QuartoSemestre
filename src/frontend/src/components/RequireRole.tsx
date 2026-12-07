'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { homeRouteForRole, type UserRole } from '@/utils/enums/user-role.enum';

interface RequireRoleProps {
  roles: readonly UserRole[];
  children: ReactNode;
}

/**
 * Guarda de autorização por perfil no cliente.
 * A proteção real ocorre nos decorators @Roles do backend; aqui evitamos que um
 * usuário autenticado com outro perfil veja uma tela inadequada (UX).
 */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const { user, ready } = useAuth();
  const router = useRouter();

  const permitido = Boolean(user && roles.includes(user.role));

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace(`${AppRoutes.LOGIN}?redirect=1`);
      return;
    }
    if (!roles.includes(user.role)) {
      // Perfil autenticado, mas sem acesso a esta tela: leva-o para a tela
      // inicial do próprio perfil (o que ele realmente pode usar).
      router.replace(homeRouteForRole(user.role));
    }
  }, [ready, user, roles, router]);

  if (!ready || !permitido) return null;
  return <>{children}</>;
}

