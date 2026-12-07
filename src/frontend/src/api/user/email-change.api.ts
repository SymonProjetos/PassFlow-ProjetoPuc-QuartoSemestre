import { api, SKIP_AUTH_REDIRECT_HEADER } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import type { RequestEmailChangeParams } from '@/utils/types/auth.type';

/**
 * POST /users/me/email-change — pede a troca do e-mail de login (RF-101).
 * Exige a senha atual; o link de confirmação é enviado ao novo e-mail.
 */
export async function requestEmailChangeApi(params: RequestEmailChangeParams): Promise<void> {
  await api.post(RoutesApi.USERS_ME_EMAIL_CHANGE, params);
}

/**
 * POST /users/email-change/confirm — efetiva a troca pelo token do link (RF-101).
 * A página é aberta a partir do e-mail, com ou sem sessão: um 401 aqui não é
 * "sessão expirada", então pulamos o tratamento global de 401.
 */
export async function confirmEmailChangeApi(token: string): Promise<void> {
  await api.post(
    RoutesApi.USERS_EMAIL_CHANGE_CONFIRM,
    { token },
    { headers: { [SKIP_AUTH_REDIRECT_HEADER]: 'true' } },
  );
}
