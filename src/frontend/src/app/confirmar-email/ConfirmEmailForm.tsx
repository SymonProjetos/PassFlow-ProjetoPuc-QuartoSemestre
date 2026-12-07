'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { confirmEmailChangeApi } from '@/api/user/email-change.api';
import { Alert } from '@/components/Alert';
import { AuthLayout } from '@/components/AuthLayout';
import { FormFooter } from '@/components/FormFooter';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';

type Estado = 'confirmando' | 'ok' | 'erro';

/** RF-101 — confirma a troca de e-mail pelo token do link recebido por e-mail. */
export function ConfirmEmailForm() {
  const token = useSearchParams().get('token') ?? '';
  const [estado, setEstado] = useState<Estado>(token ? 'confirmando' : 'erro');
  const [erro, setErro] = useState(
    'O link de confirmação está incompleto ou foi alterado. Peça uma nova troca em Minha conta.',
  );
  // O token é de uso único; a ref evita uma segunda chamada (ex.: StrictMode no dev).
  const jaConfirmou = useRef(false);

  useEffect(() => {
    if (!token || jaConfirmou.current) return;
    jaConfirmou.current = true;
    confirmEmailChangeApi(token)
      .then(() => setEstado('ok'))
      .catch((error: unknown) => {
        setErro(getRequestErrorMessage(error, 'Não foi possível confirmar a troca de e-mail.'));
        setEstado('erro');
      });
  }, [token]);

  if (estado === 'confirmando') {
    return (
      <AuthLayout title="Confirmando..." subtitle="Estamos concluindo a troca do seu e-mail.">
        <p>Um instante, por favor.</p>
      </AuthLayout>
    );
  }

  if (estado === 'ok') {
    return (
      <AuthLayout
        eyebrow="Conta"
        title="E-mail alterado!"
        subtitle="Pronto — o seu e-mail de acesso foi atualizado."
      >
        <Alert variant="success">Agora use o novo e-mail para entrar no PassFlow.</Alert>
        <FormFooter question="Tudo certo?" actionLabel="Ir para o login" href={AppRoutes.LOGIN} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Link inválido"
      subtitle="Abra a página pelo link que enviamos ao novo e-mail."
    >
      <Alert variant="error">{erro}</Alert>
      <FormFooter question="Voltar para" actionLabel="Minha conta" href={AppRoutes.ACCOUNT} />
    </AuthLayout>
  );
}
