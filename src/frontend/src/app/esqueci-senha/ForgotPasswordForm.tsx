'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { forgotPasswordApi } from '@/api/auth/password-recovery.api';
import { Alert } from '@/components/Alert';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormFooter } from '@/components/FormFooter';
import { emailField } from '@/utils/constants/zod-fields.constant';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';

const forgotPasswordFormSchema = z.object({ email: emailField() });

export type ForgotPasswordForm = z.infer<typeof forgotPasswordFormSchema>;

/**
 * RF-102 — pedido do link de redefinição de senha.
 * O backend responde 204 mesmo para e-mail inexistente; a tela mostra a mesma
 * confirmação nos dois casos, para não revelar quais e-mails têm conta.
 */
export function ForgotPasswordForm() {
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit({ email }: ForgotPasswordForm) {
    setErro(null);
    try {
      await forgotPasswordApi(email);
      setEnviadoPara(email);
    } catch (error) {
      setErro(getRequestErrorMessage(error, 'Não foi possível enviar o link.'));
    }
  }

  return (
    <AuthLayout
      eyebrow="Recuperação de acesso"
      title="Esqueceu a senha?"
      subtitle="Informe o e-mail da sua conta e enviaremos um link para você criar uma nova senha."
    >
      {erro ? <Alert variant="error">{erro}</Alert> : null}

      {enviadoPara ? (
        <>
          <Alert variant="success">
            {`Se existir uma conta com ${enviadoPara}, o link de redefinição será enviado em instantes para esse e-mail. O link vale por 30 minutos.`}
          </Alert>
          <FormFooter
            question="Já redefiniu?"
            actionLabel="Voltar ao login"
            href={AppRoutes.LOGIN}
          />
        </>
      ) : (
        <>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Field
              label="E-mail"
              type="email"
              autoComplete="email"
              placeholder="Digite o seu e-mail"
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Enviando...' : 'Enviar link de redefinição'}
            </Button>
          </form>
          <FormFooter
            question="Lembrou a senha?"
            actionLabel="Entre agora"
            href={AppRoutes.LOGIN}
          />
        </>
      )}
    </AuthLayout>
  );
}
