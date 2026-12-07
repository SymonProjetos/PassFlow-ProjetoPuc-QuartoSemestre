'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { deleteAccountApi } from '@/api/user/delete-account.api';
import { getProfileApi } from '@/api/user/get-profile.api';
import { updateProfileApi } from '@/api/user/update-profile.api';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Field, PasswordField } from '@/components/Field';
import { useAuth } from '@/providers/auth.provider';
import {
  nameField,
  passwordField,
  requiredString,
  PASSWORD_MIN,
} from '@/utils/constants/zod-fields.constant';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { applyDocumentMask } from '@/utils/helpers/document-mask.helper';
import { clearMask } from '@/utils/helpers/clear-mask.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { UpdateProfileParams, UserProfile } from '@/utils/types/auth.type';
import { cnpj, cpf } from 'cpf-cnpj-validator';
import styles from './ProfilePage.module.css';
import { ChangeEmailDialog } from '@/app/minha-conta/ChangeEmailDialog';

const nameFormSchema = z.object({
  name: nameField(),
  document: z
    .string()
    .optional()
    .refine(
      (valor) => {
        const digitos = clearMask(valor ?? '');
        if (digitos.length === 0) return true;
        return digitos.length === 11 ? cpf.isValid(digitos) : cnpj.isValid(digitos);
      },
      { message: 'Informe um CPF válido' },
    ),
});
type NameForm = z.infer<typeof nameFormSchema>;

const passwordFormSchema = z
  .object({
    currentPassword: requiredString('Informe a senha atual'),
    newPassword: passwordField(),
    confirmPassword: z.string(),
  })
  .refine((dados) => dados.confirmPassword === dados.newPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem',
  });
type PasswordForm = z.infer<typeof passwordFormSchema>;

export default function OrganizerProfilePage() {
  const { user, signOut, updateSessionUser } = useAuth();

  const [perfil, setPerfil] = useState<UserProfile | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState<string | null>(null);

  const [avisoPerfil, setAvisoPerfil] = useState<{
    variant: 'error' | 'success';
    texto: string;
  } | null>(null);
  const [erroSenha, setErroSenha] = useState<string | null>(null);

  const [modalExclusao, setModalExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);
  const [modalEmail, setModalEmail] = useState(false);

  const nameForm = useForm<NameForm>({
    resolver: zodResolver(nameFormSchema),
    defaultValues: { name: '', document: '' },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const cpfEditavel = !perfil?.document;
  const { reset: resetNameForm } = nameForm;

  useEffect(() => {
    let ativo = true;
    getProfileApi()
      .then((dados) => {
        if (!ativo) return;
        setPerfil(dados);
        resetNameForm({ name: dados.name, document: '' });
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErroCarregar(getRequestErrorMessage(error, 'Não foi possível carregar os seus dados.'));
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [resetNameForm]);

  async function salvarNome({ name, document }: NameForm) {
    setAvisoPerfil(null);
    const nomeMudou = name !== perfil?.name;
    const digitosCpf = cpfEditavel ? clearMask(document ?? '') : '';
    const vaiDefinirCpf = digitosCpf.length > 0;

    if (!nomeMudou && !vaiDefinirCpf) {
      setAvisoPerfil({ variant: 'success', texto: 'Nenhuma alteração para salvar.' });
      return;
    }

    const params: UpdateProfileParams = {};
    if (nomeMudou) params.name = name;
    if (vaiDefinirCpf) params.document = digitosCpf;

    try {
      const atualizado = await updateProfileApi(params);
      setPerfil(atualizado);
      resetNameForm({ name: atualizado.name, document: '' });
      if (nomeMudou) updateSessionUser({ name: atualizado.name });
      setAvisoPerfil({ variant: 'success', texto: 'Dados atualizados com sucesso.' });
    } catch (error) {
      setAvisoPerfil({
        variant: 'error',
        texto: getRequestErrorMessage(error, 'Não foi possível salvar.'),
      });
    }
  }

  async function alterarSenha({ currentPassword, newPassword }: PasswordForm) {
    setErroSenha(null);
    try {
      await updateProfileApi({ currentPassword, newPassword });
      signOut({ redirectTo: `${AppRoutes.LOGIN}?senha=alterada` });
    } catch (error) {
      setErroSenha(getRequestErrorMessage(error, 'Não foi possível alterar a senha.'));
    }
  }

  async function excluirConta() {
    setErroExclusao(null);
    setExcluindo(true);
    try {
      await deleteAccountApi();
      signOut({ redirectTo: `${AppRoutes.LOGIN}?conta=excluida` });
    } catch (error) {
      setErroExclusao(getRequestErrorMessage(error, 'Não foi possível excluir a conta.'));
      setExcluindo(false);
    }
  }

  if (carregando) {
    return (
      <main className={styles.page}>
        <p className={styles.lead}>Carregando dados do perfil...</p>
      </main>
    );
  }

  return (
    <main className={`${styles.page} ${styles.pageWide}`}>
      <h1 className={styles.heading}>Meu Perfil</h1>
      <p className={styles.lead}>Gerencie as suas informações pessoais e de segurança.</p>

      {erroCarregar ? <Alert variant="error">{erroCarregar}</Alert> : null}

      <div className={styles.profileLayout}>
        <div className={styles.profileMain}>
          <section className={styles.card} aria-labelledby="dados-titulo">
            <h2 className={styles.cardTitle} id="dados-titulo">
              Dados Pessoais
            </h2>

            {avisoPerfil ? <Alert variant={avisoPerfil.variant}>{avisoPerfil.texto}</Alert> : null}

            <form onSubmit={nameForm.handleSubmit(salvarNome)} noValidate>
              <Field
                label="Nome completo"
                autoComplete="name"
                placeholder="Digite o seu nome"
                error={nameForm.formState.errors.name?.message}
                {...nameForm.register('name')}
              />

              <div className={styles.grid}>
                <div className={styles.readonly}>
                  <div className={styles.readonlyHead}>
                    <span className={styles.readonlyLabel}>E-mail</span>
                    <button
                      type="button"
                      className={styles.alterarLink}
                      onClick={() => setModalEmail(true)}
                    >
                      <i className="bi bi-pencil" aria-hidden="true" /> Alterar
                    </button>
                  </div>
                  <div className={styles.readonlyBox}>{perfil?.email ?? user?.email}</div>
                </div>

                {cpfEditavel ? (
                  <Field
                    label="CPF"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="000.000.000-00"
                    hint="Você só poderá informar o CPF uma vez."
                    error={nameForm.formState.errors.document?.message}
                    {...nameForm.register('document', {
                      onChange: (event) =>
                        nameForm.setValue('document', applyDocumentMask(event.target.value)),
                    })}
                  />
                ) : (
                  <div className={styles.readonly}>
                    <div className={styles.readonlyHead}>
                      <span className={styles.readonlyLabel}>CPF</span>
                      <i className={`bi bi-lock-fill ${styles.lock}`} aria-hidden="true" />
                    </div>
                    <div className={styles.readonlyBox}>
                      {perfil?.document ? applyDocumentMask(perfil.document) : 'Não informado'}
                    </div>
                  </div>
                )}
              </div>

              <Button type="submit" loading={nameForm.formState.isSubmitting}>
                {nameForm.formState.isSubmitting ? 'Guardando...' : 'Guardar alterações'}
              </Button>
            </form>
          </section>

          <section className={styles.card} aria-labelledby="seguranca-titulo">
            <h2 className={styles.cardTitle} id="seguranca-titulo">
              Segurança
            </h2>
            <p className={styles.cardText}>
              Trocar a senha encerra a sessão em todos os aparelhos. Você entrará de novo com a
              senha nova.
            </p>
            {erroSenha ? <Alert variant="error">{erroSenha}</Alert> : null}

            <form onSubmit={passwordForm.handleSubmit(alterarSenha)} noValidate>
              <PasswordField
                label="Senha atual"
                autoComplete="current-password"
                placeholder="Digite a sua senha atual"
                error={passwordForm.formState.errors.currentPassword?.message}
                {...passwordForm.register('currentPassword')}
              />
              <PasswordField
                label="Nova senha"
                autoComplete="new-password"
                placeholder="Digite a sua nova senha"
                hint={`Mínimo de ${PASSWORD_MIN} caracteres`}
                error={passwordForm.formState.errors.newPassword?.message}
                {...passwordForm.register('newPassword')}
              />
              <PasswordField
                label="Confirme a nova senha"
                autoComplete="new-password"
                placeholder="Digite a sua nova senha novamente"
                error={passwordForm.formState.errors.confirmPassword?.message}
                {...passwordForm.register('confirmPassword')}
              />
              <Button type="submit" variant="secondary" loading={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting ? 'Alterando...' : 'Alterar senha'}
              </Button>
            </form>
          </section>
        </div>

        <aside
          className={`${styles.card} ${styles.danger} ${styles.aside}`}
          aria-labelledby="apagar-titulo"
        >
          <div className={styles.dangerHeader}>
            <span className={styles.dangerIconBadge} aria-hidden="true">
              !
            </span>
            <h2 className={styles.dangerHeaderTitle} id="apagar-titulo">
              Atenção
            </h2>
          </div>

          <p className={styles.dangerSubtitle}>Apagar conta</p>
          <p className={styles.cardText}>
            Ao apagar a sua conta, os seus dados pessoais são removidos permanentemente, de acordo
            com a nossa política de privacidade (LGPD). Esta ação não pode ser desfeita.
          </p>

          {erroExclusao ? <Alert variant="error">{erroExclusao}</Alert> : null}

          <Button type="button" variant="danger" onClick={() => setModalExclusao(true)}>
            Eliminar Conta
          </Button>
        </aside>
      </div>

      <ChangeEmailDialog open={modalEmail} onClose={() => setModalEmail(false)} />

      <ConfirmDialog
        open={modalExclusao}
        title="Tem a certeza?"
        description={
          <p>
            Esta ação é irreversível. Todos os seus dados pessoais, históricos de compras e
            ingressos ativos serão perdidos para sempre.
          </p>
        }
        confirmLabel="Sim, Apagar Conta"
        loadingLabel="Apagando..."
        loading={excluindo}
        error={erroExclusao}
        onConfirm={excluirConta}
        onClose={() => {
          if (!excluindo) setModalExclusao(false);
        }}
      />
    </main>
  );
}