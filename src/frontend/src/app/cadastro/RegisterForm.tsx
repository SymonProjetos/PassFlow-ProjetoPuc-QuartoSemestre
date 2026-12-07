'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { registerApi } from '@/api/auth/register.api';
import { Alert } from '@/components/Alert';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { Field, PasswordField } from '@/components/Field';
import { FormFooter } from '@/components/FormFooter';
import { RoleTabs } from '@/components/RoleTabs';
import { useAuth } from '@/providers/auth.provider';
import {
  documentField,
  emailField,
  nameField,
  passwordField,
  PASSWORD_MIN,
} from '@/utils/constants/zod-fields.constant';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { UserRole, type SelfRegisterRole } from '@/utils/enums/user-role.enum';
import { clearMask } from '@/utils/helpers/clear-mask.helper';
import { applyDocumentMask } from '@/utils/helpers/document-mask.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import styles from './RegisterForm.module.css';

const registerFormSchema = z
  .object({
    role: z.enum([UserRole.CUSTOMER, UserRole.ORGANIZER]),
    name: nameField(),
    email: emailField(),
    /** Só o organizador informa o documento — é quem recebe o repasse das vendas. */
    document: z.string().optional(),
    password: passwordField(),
    confirmPassword: z.string(),
    terms: z
      .boolean()
      .refine((aceito) => aceito, 'É preciso aceitar os termos para continuar'),
  })
  .refine((dados) => dados.confirmPassword === dados.password, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem',
  })
  .superRefine((dados, ctx) => {
    if (dados.role !== UserRole.ORGANIZER) return;
    const resultado = documentField().safeParse(dados.document ?? '');
    if (!resultado.success) {
      ctx.addIssue({
        code: 'custom',
        path: ['document'],
        message: resultado.error.issues[0].message,
      });
    }
  });

export type RegisterForm = z.infer<typeof registerFormSchema>;

/** RF-101 — cadastro de cliente (comprador) ou organizador. */
export function RegisterForm() {
  const router = useRouter();
  const { signIn, user, ready } = useAuth();
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      role: UserRole.CUSTOMER,
      name: '',
      email: '',
      document: '',
      password: '',
      confirmPassword: '',
      terms: false,
    },
  });

  const role = watch('role');
  const isOrganizer = role === UserRole.ORGANIZER;

  useEffect(() => {
    if (ready && user) router.replace(AppRoutes.HOME);
  }, [ready, user, router]);

  function trocarPerfil(novoPerfil: SelfRegisterRole) {
    setValue('role', novoPerfil);
    // Voltar para "Quero Comprar" esconde o campo: o erro dele não pode ficar preso.
    if (novoPerfil !== UserRole.ORGANIZER) clearErrors('document');
  }

  async function onSubmit(dados: RegisterForm) {
    setErroGeral(null);
    try {
      // O cadastro já devolve o JWT: o usuário entra direto, sem passar pelo login.
      const auth = await registerApi({
        name: dados.name,
        email: dados.email,
        password: dados.password,
        role: dados.role,
        // O backend guarda o documento só com dígitos.
        ...(isOrganizer && dados.document ? { document: clearMask(dados.document) } : {}),
      });
      signIn(auth);
      router.replace(AppRoutes.HOME);
    } catch (error) {
      setErroGeral(getRequestErrorMessage(error, 'Não foi possível criar a conta.'));
    }
  }

  return (
    <AuthLayout
      title="Crie a sua conta"
      subtitle="Cadastre-se no PassFlow para gerenciar seus ingressos, assentos e eventos."
    >
      {erroGeral ? <Alert variant="error">{erroGeral}</Alert> : null}

      <RoleTabs value={role} onChange={trocarPerfil} disabled={isSubmitting} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field
          label="Nome"
          autoComplete="name"
          placeholder={isOrganizer ? 'Digite o seu nome ou da empresa' : 'Digite o seu nome'}
          error={errors.name?.message}
          {...register('name')}
        />
        <Field
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="Digite o seu e-mail"
          error={errors.email?.message}
          {...register('email')}
        />

        {isOrganizer ? (
          <Field
            label="CPF/CNPJ"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Digite o seu CPF ou o CNPJ da empresa"
            error={errors.document?.message}
            {...register('document', {
              onChange: (event) => setValue('document', applyDocumentMask(event.target.value)),
            })}
          />
        ) : null}

        <PasswordField
          label="Senha"
          autoComplete="new-password"
          placeholder="Digite a sua senha"
          hint={`Mínimo de ${PASSWORD_MIN} caracteres`}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordField
          label="Confirme a senha"
          autoComplete="new-password"
          placeholder="Digite a sua senha novamente"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <label className={styles.terms}>
          <input type="checkbox" {...register('terms')} />
          <span>
            Li e concordo com os <strong>Termos e Condições</strong> e com a{' '}
            <strong>Política de Privacidade</strong>.
          </span>
        </label>
        {errors.terms?.message ? <Alert variant="error">{errors.terms.message}</Alert> : null}

        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Cadastrando...' : 'Cadastrar'}
        </Button>
      </form>

      <FormFooter question="Já tem uma conta?" actionLabel="Entre agora" href={AppRoutes.LOGIN} />
    </AuthLayout>
  );
}
