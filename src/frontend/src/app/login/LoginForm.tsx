'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { loginApi } from '@/api/auth/login.api';
import { Alert } from '@/components/Alert';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { Field, PasswordField } from '@/components/Field';
import { FormFooter } from '@/components/FormFooter';
import { useAuth } from '@/providers/auth.provider';
import { emailField, requiredString } from '@/utils/constants/zod-fields.constant';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { LocalStorageKeys } from '@/utils/enums/local-storage-keys.enum';
import { homeRouteForRole, type UserRole } from '@/utils/enums/user-role.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import styles from './LoginForm.module.css';

const loginFormSchema = z.object({
  email: emailField(),
  // A senha só precisa existir: quem decide se está certa é o backend.
  password: requiredString('Informe a senha'),
  remember: z.boolean(),
});

export type LoginForm = z.infer<typeof loginFormSchema>;

/** RF-102 — login por e-mail e senha. */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { signIn, user, ready } = useAuth();
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '', remember: false },
  });

  const redirectParam = params.get('redirect');
  // Destino após o login: um `redirect` explícito tem prioridade; senão, cada
  // perfil vai para a sua tela inicial (organizador → painel, cliente → home).
  const destinoPosLogin = (role: UserRole) =>
    redirectParam && redirectParam.startsWith('/') ? redirectParam : homeRouteForRole(role);

  // Quem já está logado não vê a tela de login.
  useEffect(() => {
    if (ready && user) router.replace(destinoPosLogin(user.role));
  }, [ready, user, router, redirectParam]);

  useEffect(() => {
    const lembrado = window.localStorage.getItem(LocalStorageKeys.REMEMBERED_EMAIL);
    if (lembrado) {
      setValue('email', lembrado);
      setValue('remember', true);
    }
  }, [setValue]);

  // Avisos vindos do redirecionamento de outras telas.
  const aviso =
    params.get('sessao') === 'expirada'
      ? 'Sua sessão foi encerrada. Entre novamente para continuar.'
      : params.get('senha') === 'alterada'
        ? 'Senha alterada com sucesso. Entre com a nova senha.'
        : params.get('conta') === 'excluida'
          ? 'Conta excluída. Seus dados pessoais foram anonimizados conforme a LGPD.'
          : params.get('redirect')
            ? 'Entre na sua conta para acessar esta página.'
            : null;

  async function onSubmit({ email, password, remember }: LoginForm) {
    setErro(null);
    try {
      const auth = await loginApi({ email, password });

      if (remember) {
        window.localStorage.setItem(LocalStorageKeys.REMEMBERED_EMAIL, auth.user.email);
      } else {
        window.localStorage.removeItem(LocalStorageKeys.REMEMBERED_EMAIL);
      }

      signIn(auth);
      router.replace(destinoPosLogin(auth.user.role));
    } catch (error) {
      // O backend devolve a mesma mensagem para e-mail inexistente e senha
      // errada, de propósito: a tela não revela quais e-mails têm conta.
      setErro(getRequestErrorMessage(error, 'E-mail ou senha inválidos.'));
    }
  }

  return (
    <AuthLayout
      eyebrow="Bem-vindo de volta"
      title="Acesse sua conta"
      subtitle="Entre no PassFlow para gerenciar seus ingressos, assentos e eventos."
    >
      {erro ? <Alert variant="error">{erro}</Alert> : null}
      {!erro && aviso ? <Alert variant="success">{aviso}</Alert> : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="Digite o seu e-mail"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Senha"
          autoComplete="current-password"
          placeholder="Digite a sua senha"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className={styles.options}>
          <label className={styles.remember}>
            <input type="checkbox" {...register('remember')} />
            Lembrar de mim
          </label>
          <Link className={styles.forgot} href={AppRoutes.FORGOT_PASSWORD}>
            Esqueceu a senha?
          </Link>
        </div>

        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Entrando...' : 'Login'}
        </Button>
      </form>

      <FormFooter
        question="Não tem uma conta?"
        actionLabel="Cadastre-se agora"
        href={AppRoutes.REGISTER}
      />
    </AuthLayout>
  );
}
