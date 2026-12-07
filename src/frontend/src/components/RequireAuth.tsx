'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';

/**
 * Guarda das páginas privadas (RF-102).
 * Enquanto a sessão guardada não é lida nada é renderizado, para a tela não
 * piscar o conteúdo antes do redirecionamento.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  // Lembra se houve sessão nesta montagem. Assim distinguimos o visitante
  // anônimo (acesso direto à URL privada) de quem acabou de sair: no logout,
  // exclusão de conta ou troca de senha, o próprio signOut já redireciona com o
  // aviso correto (?conta=excluida, ?senha=alterada, ?sessao=expirada); se este
  // guardião também redirecionasse, o `?redirect=1` venceria a corrida e engoliria
  // aquele aviso.
  const teveSessao = useRef(false);
  if (user) teveSessao.current = true;

  useEffect(() => {
    if (ready && !user && !teveSessao.current) {
      router.replace(`${AppRoutes.LOGIN}?redirect=1`);
    }
  }, [ready, user, router]);

  if (!ready || !user) return null;
  return <>{children}</>;
}
