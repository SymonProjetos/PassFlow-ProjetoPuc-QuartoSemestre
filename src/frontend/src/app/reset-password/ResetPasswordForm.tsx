'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { resetPasswordApi } from '@/api/auth/password-recovery.api';
import { Alert } from '@/components/Alert';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { PasswordField } from '@/components/Field';
import { FormFooter } from '@/components/FormFooter';
import { passwordField, PASSWORD_MIN } from '@/utils/constants/zod-fields.constant';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';

const resetPasswordFormSchema = z
  .object({
    password: passwordField(),
    confirmPassword: z.string(),
  })
  .refine((dados) => dados.confirmPassword === dados.password, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem',
  });

export type ResetPasswordForm = z.infer<typeof resetPasswordFormSchema>;

/** RF-102 — grava a nova senha usando o token do link recebido por e-mail. */
export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  async function onSubmit({ password }: ResetPasswordForm) {
    setErroGeral(null);
    try {
      await resetPasswordApi(token, password);
      // A redefinição encerra as sessões abertas: o acesso é refeito no login.
      router.replace(`${AppRoutes.LOGIN}?senha=alterada`);
    } catch (error) {
      setErroGeral(getRequestErrorMessage(error, 'Link de redefinição inválido ou expirado.'));
    }
  }

  // Sem token não há o que redefinir: oferece o pedido de um link novo.
  if (!token) {
    return (
      <AuthLayout title="Link inválido" subtitle="Abra a página pelo link que enviamos por e-mail.">
        <Alert variant="error">
          O link de redefinição está incompleto ou foi alterado. Peça um novo link para continuar.
        </Alert>
        <FormFooter
          question="Precisa de um novo link?"
          actionLabel="Recuperar senha"
          href={AppRoutes.FORGOT_PASSWORD}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Recuperação de acesso"
      title="Criar nova senha"
      subtitle="Escolha uma nova senha para entrar na sua conta PassFlow."
    >
      {erroGeral ? <Alert variant="error">{erroGeral}</Alert> : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <PasswordField
          label="Nova senha"
          autoComplete="new-password"
          placeholder="Digite a sua nova senha"
          hint={`Mínimo de ${PASSWORD_MIN} caracteres`}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordField
          label="Confirme a nova senha"
          autoComplete="new-password"
          placeholder="Digite a sua nova senha novamente"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
        </Button>
      </form>

      <FormFooter question="Lembrou a senha?" actionLabel="Entre agora" href={AppRoutes.LOGIN} />
    </AuthLayout>
  );
}
