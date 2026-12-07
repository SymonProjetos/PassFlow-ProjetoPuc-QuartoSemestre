import { api, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { UserProfile } from '@/utils/types/auth.type';

/**
 * Conferência da sessão feita pelo AuthProvider ao abrir a aplicação (RF-102).
 *
 * Usa a mesma rota do perfil, mas com `X-Skip-Auth-Redirect`: aqui o `401` é a
 * resposta esperada para quem nunca entrou, e não uma sessão que caiu. Sem esse
 * cabeçalho, o tratamento global de 401 mandaria todo visitante anônimo para
 * `/login?sessao=expirada` — com direito a "Sua sessão foi encerrada" na cara
 * de quem acabou de chegar.
 *
 * Devolve `null` quando não há sessão, em vez de lançar: para quem chama, a
 * ausência de sessão é um resultado normal.
 */
export async function checkSessionApi(): Promise<UserProfile | null> {
  try {
    const { data } = await api.get<UserProfile>(RoutesApi.USERS_ME, {
      headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' },
    });
    return data;
  } catch {
    // 401 (sem sessão) ou backend fora: em ambos os casos, visitante anônimo.
    return null;
  }
}
