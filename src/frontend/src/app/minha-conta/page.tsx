'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/auth.provider';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import UserAccountPage from './AccountPage';

export default function MinhaContaPage() {
  const { user, ready } = useAuth();
  const router = useRouter();

  const isManager = user?.role ? ORGANIZER_ROLES.includes(user.role) : false;

  useEffect(() => {
    // Se o usuário logado for Organizador/Admin, redireciona para o painel com Sidebar
    if (ready && isManager) {
      router.replace('/painel/perfil');
    }
  }, [isManager, ready, router]);

  // Evita piscar a tela enquanto checa a sessão ou redireciona
  if (!ready || isManager) {
    return null;
  }

  // Renderiza a tela do comprador (com SiteHeader)
  return <UserAccountPage />;
}