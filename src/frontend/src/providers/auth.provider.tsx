'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { setUnauthorizedHandler } from '@/lib/axios';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import type { AuthResponse, SessionUser } from '@/utils/types/auth.type';

interface AuthContextValue {
  user: SessionUser | null;
  /** false enquanto a sessão ainda não foi conferida com o backend. */
  ready: boolean;
  signIn: (auth: AuthResponse) => void;
  signOut: (options?: { redirectTo?: string }) => void;
  /** Reflete no cabeçalho o nome alterado em PATCH /users/me. */
  updateSessionUser: (patch: Partial<SessionUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Estado global de autenticação (RF-102).
 *
 * O JWT **não passa pelo JavaScript**: o identity-service o grava num cookie
 * `HttpOnly` + `SameSite=Lax` no login e no cadastro, o navegador o reenvia
 * sozinho e o API Gateway o converte em `Authorization` antes de repassar aos
 * microsserviços. Nem este provider nem qualquer outro código da página
 * conseguem ler o token, então um XSS não tem o que exfiltrar — e o
 * `SameSite=Lax` impede que um site de terceiros dispare ações autenticadas
 * (CSRF).
 *
 * Como não há token guardado para inspecionar, quem diz se a sessão existe é o
 * próprio backend: ao abrir a aplicação chamamos `GET /users/me`. Resposta
 * `200` significa sessão viva; `401`, visitante anônimo.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  // O tratamento de 401 roda fora do React; a ref evita recriá-lo a cada render.
  const encerrarSessaoRef = useRef<(options?: { redirectTo?: string }) => void>(() => {});

  /** Limpa o estado local. O cookie é apagado pelo backend (ou já expirou). */
  const limparSessao = useCallback(
    (redirectTo: string) => {
      setUser(null);
      router.replace(redirectTo);
    },
    [router],
  );

  const signOut = useCallback(
    (options?: { redirectTo?: string }) => {
      // Sem await: a saída não deve ficar presa à resposta do servidor.
      void logoutApi().catch(() => undefined);
      limparSessao(options?.redirectTo ?? AppRoutes.LOGIN);
    },
    [limparSessao],
  );

  encerrarSessaoRef.current = (options) =>
    limparSessao(options?.redirectTo ?? AppRoutes.LOGIN);

  const signIn = useCallback((auth: AuthResponse) => {
    // O cookie de sessão já veio no Set-Cookie da resposta; aqui só guardamos
    // os dados de exibição (nome, e-mail e perfil).
    setUser(auth.user);
  }, []);

  const updateSessionUser = useCallback((patch: Partial<SessionUser>) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }, []);

  // Confere com o backend se o cookie de sessão ainda vale. O 401 daqui é o
  // caso normal de quem não entrou, então esta chamada não passa pelo
  // tratamento global de 401 (ver check-session.api.ts).
  useEffect(() => {
    let ativo = true;

    checkSessionApi()
      .then((perfil) => {
        if (!ativo) return;
        setUser(
          perfil
            ? { id: perfil.id, name: perfil.name, email: perfil.email, role: perfil.role }
            : null,
        );
      })
      .finally(() => {
        if (ativo) setReady(true);
      });

    return () => {
      ativo = false;
    };
  }, []);

  // 401 em qualquer chamada autenticada: o cookie expirou, a senha foi trocada
  // ou a conta foi excluída. O cookie já não vale, então basta limpar a tela.
  useEffect(() => {
    setUnauthorizedHandler(() =>
      encerrarSessaoRef.current({ redirectTo: `${AppRoutes.LOGIN}?sessao=expirada` }),
    );
    return () => setUnauthorizedHandler(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, signIn, signOut, updateSessionUser }),
    [user, ready, signIn, signOut, updateSessionUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return context;
}
