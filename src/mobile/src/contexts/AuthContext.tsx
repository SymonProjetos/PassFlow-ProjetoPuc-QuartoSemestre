import { router } from 'expo-router';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAccessToken, setUnauthorizedHandler } from '@/services/api';
import {
  login as loginRequest,
  register as registerRequest,
  RegisterParams,
  SessionUser,
} from '@/services/auth';
import { secureStorage } from '@/services/secure-storage';

const TOKEN_KEY = 'passflow.token';
const USER_KEY = 'passflow.user';

interface AuthState {
  /** true enquanto a sessão salva no aparelho é carregada */
  loading: boolean;
  user: SessionUser | null;
  signIn(email: string, password: string): Promise<void>;
  signUp(params: RegisterParams): Promise<void>;
  signOut(): Promise<void>;
  /** Atualiza o usuário em memória e no armazenamento (ex.: após editar o perfil). */
  updateUser(user: SessionUser): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * Sessão do usuário: guarda o token no armazenamento seguro, entrega o token ao
 * cliente HTTP (services/api.ts) e encerra a sessão quando a API responde 401.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);

  const signOut = useCallback(async () => {
    setAccessToken(null);
    setUser(null);
    await Promise.all([secureStorage.remove(TOKEN_KEY), secureStorage.remove(USER_KEY)]);
  }, []);

  useEffect(() => {
    // 401 em chamada autenticada = token expirado, senha trocada ou conta
    // excluída: encerra a sessão E volta ao login imediatamente (igual ao web).
    // Sem a navegação imperativa, a tela ativa ficava exibindo a mensagem crua
    // do backend ("Token inválido ou expirado") em vez de redirecionar.
    setUnauthorizedHandler(() => {
      void signOut();
      router.replace('/login');
    });
    (async () => {
      try {
        const [token, storedUser] = await Promise.all([
          secureStorage.get(TOKEN_KEY),
          secureStorage.get(USER_KEY),
        ]);
        if (token && storedUser) {
          setAccessToken(token);
          setUser(JSON.parse(storedUser));
        }
      } finally {
        setLoading(false);
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  /** Persiste a sessão recebida do login/cadastro. */
  const startSession = useCallback(async (accessToken: string, sessionUser: SessionUser) => {
    setAccessToken(accessToken);
    setUser(sessionUser);
    await Promise.all([
      secureStorage.set(TOKEN_KEY, accessToken),
      secureStorage.set(USER_KEY, JSON.stringify(sessionUser)),
    ]);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { accessToken, user: loggedUser } = await loginRequest(email.trim(), password);
      await startSession(accessToken, loggedUser);
    },
    [startSession],
  );

  const signUp = useCallback(
    async (params: RegisterParams) => {
      const { accessToken, user: newUser } = await registerRequest(params);
      await startSession(accessToken, newUser);
    },
    [startSession],
  );

  const updateUser = useCallback(async (nextUser: SessionUser) => {
    setUser(nextUser);
    await secureStorage.set(USER_KEY, JSON.stringify(nextUser));
  }, []);

  const value = useMemo(
    () => ({ loading, user, signIn, signUp, signOut, updateUser }),
    [loading, user, signIn, signUp, signOut, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return context;
}

/** Perfis que podem acessar o painel do organizador no mobile (RF-119). */
export function canAccessDashboard(user: SessionUser | null) {
  return user?.role === 'organizer' || user?.role === 'org_admin' || user?.role === 'admin';
}

/** Perfis que podem usar a validação de entrada (RF-117/118). */
export function canUseGate(user: SessionUser | null) {
  return (
    user?.role === 'gate_operator' ||
    user?.role === 'organizer' ||
    user?.role === 'org_admin' ||
    user?.role === 'admin'
  );
}
