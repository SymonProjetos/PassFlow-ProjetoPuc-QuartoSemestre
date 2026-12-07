'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getProfileApi } from '@/api/user/get-profile.api';
import { listTeamApi } from '@/api/user/list-team.api';
import { removeTeamMemberApi } from '@/api/user/remove-team-member.api';
import { updateOrganizationApi } from '@/api/user/update-organization.api';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Field } from '@/components/Field';
import { RequireRole } from '@/components/RequireRole';
import { useAuth } from '@/providers/auth.provider';
import { nameField } from '@/utils/constants/zod-fields.constant';
import { ORGANIZER_ROLES, USER_ROLE_LABEL, UserRole } from '@/utils/enums/user-role.enum';
import { applyDocumentMask } from '@/utils/helpers/document-mask.helper';
import { applyPhoneMask } from '@/utils/helpers/phone-mask.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { TeamMember, UserProfile } from '@/utils/types/auth.type';
import styles from './SettingsPage.module.css';
import { TeamMemberDialog } from './TeamMemberDialog';

const emailOpcional = z
  .string()
  .trim()
  .refine((v) => v === '' || z.email().safeParse(v).success, {
    message: 'Informe um e-mail válido',
  });

const organizationFormSchema = z.object({
  name: nameField(),
  contactEmail: emailOpcional,
  phone: z.string().trim().max(20, 'O telefone pode ter no máximo 20 caracteres'),
});
type OrganizationForm = z.infer<typeof organizationFormSchema>;

/** Gestão da organização e da equipe: restrita ao organizador/administrador da organização. */
export default function OrganizerSettingsPage() {
  return (
    <RequireRole roles={ORGANIZER_ROLES}>
      <OrganizerSettingsContent />
    </RequireRole>
  );
}

function OrganizerSettingsContent() {
  const { user, updateSessionUser } = useAuth();

  const [perfil, setPerfil] = useState<UserProfile | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState<string | null>(null);

  const [avisoPerfil, setAvisoPerfil] = useState<{
    variant: 'error' | 'success';
    texto: string;
  } | null>(null);

  const [equipe, setEquipe] = useState<TeamMember[]>([]);
  const [erroEquipe, setErroEquipe] = useState<string | null>(null);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [membroRemover, setMembroRemover] = useState<TeamMember | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemocao, setErroRemocao] = useState<string | null>(null);

  const role = perfil?.role ?? user?.role;
  const isOrgOwner = role === UserRole.ORGANIZER;

  const organizationForm = useForm<OrganizationForm>({
    resolver: zodResolver(organizationFormSchema),
    defaultValues: { name: '', contactEmail: '', phone: '' },
  });

  const { reset: resetOrganizationForm } = organizationForm;

  useEffect(() => {
    let ativo = true;
    getProfileApi()
      .then((dados) => {
        if (!ativo) return;
        setPerfil(dados);
        resetOrganizationForm({
          name: dados.name,
          contactEmail: dados.contactEmail ?? '',
          phone: dados.phone ? applyPhoneMask(dados.phone) : '',
        });
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErroCarregar(
            getRequestErrorMessage(error, 'Não foi possível carregar os dados da organização.'),
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [resetOrganizationForm]);

  const carregarEquipe = useCallback(() => {
    setErroEquipe(null);
    listTeamApi()
      .then(setEquipe)
      .catch((error: unknown) =>
        setErroEquipe(getRequestErrorMessage(error, 'Não foi possível carregar a equipe.')),
      );
  }, []);

  useEffect(() => {
    if (!carregando) carregarEquipe();
  }, [carregando, carregarEquipe]);

  async function salvarEmpresa({ name, contactEmail, phone }: OrganizationForm) {
    setAvisoPerfil(null);

    const semAlteracao =
      name === perfil?.name &&
      contactEmail === (perfil?.contactEmail ?? '') &&
      phone === (perfil?.phone ? applyPhoneMask(perfil.phone) : '');
    if (semAlteracao) {
      setAvisoPerfil({ variant: 'success', texto: 'Nenhuma alteração para salvar.' });
      return;
    }

    try {
      const atualizado = await updateOrganizationApi({ name, contactEmail, phone });
      setPerfil(atualizado);
      resetOrganizationForm({
        name: atualizado.name,
        contactEmail: atualizado.contactEmail ?? '',
        phone: atualizado.phone ? applyPhoneMask(atualizado.phone) : '',
      });
      updateSessionUser({ name: atualizado.name });
      setAvisoPerfil({ variant: 'success', texto: 'Dados atualizados com sucesso.' });
    } catch (error) {
      setAvisoPerfil({
        variant: 'error',
        texto: getRequestErrorMessage(error, 'Não foi possível salvar.'),
      });
    }
  }

  function membroCriado(member: TeamMember) {
    setEquipe((atual) => [...atual, member]);
  }

  async function confirmarRemocao() {
    if (!membroRemover) return;
    setErroRemocao(null);
    setRemovendo(true);
    try {
      await removeTeamMemberApi(membroRemover.id);
      setEquipe((atual) => atual.filter((m) => m.id !== membroRemover.id));
      setMembroRemover(null);
    } catch (error) {
      setErroRemocao(getRequestErrorMessage(error, 'Não foi possível remover o membro.'));
    } finally {
      setRemovendo(false);
    }
  }

  const getRoleBadgeClass = (userRole: string) => {
    switch (userRole) {
      case UserRole.ORGANIZER:
        return `${styles.badge} ${styles.badgeOrganizer}`;
      case UserRole.ORG_ADMIN:
        return `${styles.badge} ${styles.badgeAdmin}`;
      default:
        return `${styles.badge} ${styles.badgeOperator}`;
    }
  };

  if (carregando) {
    return (
      <main className={styles.page}>
        <p className={styles.lead}>Carregando configurações...</p>
      </main>
    );
  }

  return (
    <main className={`${styles.page} ${styles.pageWide}`}>
      <h1 className={styles.heading}>Configurações da Conta</h1>
      <p className={styles.lead}>
        {isOrgOwner
          ? 'Gerencie as informações da sua organização e a sua equipe.'
          : 'Gerencie a equipe da organização.'}
      </p>

      {erroCarregar ? <Alert variant="error">{erroCarregar}</Alert> : null}

      {isOrgOwner && (
        <section className={styles.card} aria-labelledby="empresa-titulo">
          <h2 className={styles.cardTitle} id="empresa-titulo">
            Perfil da Empresa
          </h2>
          <p className={styles.cardText}>
            O CPF/CNPJ e o e-mail de acesso são definidos no cadastro e não podem ser alterados por aqui.
          </p>

          {avisoPerfil ? <Alert variant={avisoPerfil.variant}>{avisoPerfil.texto}</Alert> : null}

          <form onSubmit={organizationForm.handleSubmit(salvarEmpresa)} noValidate>
            <div className={styles.grid}>
              <Field
                label="Nome da empresa"
                autoComplete="organization"
                placeholder="Digite o nome da sua organização"
                error={organizationForm.formState.errors.name?.message}
                {...organizationForm.register('name')}
              />
              <Field
                label="CPF/CNPJ"
                value={perfil?.document ? applyDocumentMask(perfil.document) : '—'}
                readOnly
                tabIndex={-1}
              />
              <Field
                label="E-mail de contato"
                type="email"
                autoComplete="email"
                placeholder="contato@suaempresa.com"
                error={organizationForm.formState.errors.contactEmail?.message}
                {...organizationForm.register('contactEmail')}
              />
              <Field
                label="Telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(31) 99999-9999"
                error={organizationForm.formState.errors.phone?.message}
                {...organizationForm.register('phone', {
                  onChange: (event) =>
                    organizationForm.setValue('phone', applyPhoneMask(event.target.value)),
                })}
              />
            </div>
            <Button type="submit" loading={organizationForm.formState.isSubmitting}>
              {organizationForm.formState.isSubmitting ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </form>
        </section>
      )}

      <section className={styles.card} aria-labelledby="equipe-titulo">
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="equipe-titulo">
            Gestão de Equipe
          </h2>
          <button
            type="button"
            className={styles.newMemberButton}
            onClick={() => setDialogAberto(true)}
          >
            + Novo Membro
          </button>
        </div>

        {erroEquipe ? <Alert variant="error">{erroEquipe}</Alert> : null}
        {erroRemocao ? <Alert variant="error">{erroRemocao}</Alert> : null}

        <div className={styles.tableContainer}>
          <div className={styles.tableHeader}>
            <span className={styles.colName}>NOME</span>
            <span className={styles.colRole}>CARGO</span>
            <span className={styles.colActions}>AÇÕES</span>
          </div>

          {equipe.length === 0 ? (
            <p className={styles.empty}>
              Nenhum membro na equipe ainda. Use "+ Novo Membro" para adicionar o primeiro operador.
            </p>
          ) : (
            <div className={styles.tableBody}>
              {equipe.map((membro) => (
                <div key={membro.id} className={styles.tableRow}>
                  <div className={styles.colName}>
                    <strong>{membro.name}</strong>
                    <span className={styles.emailText}>{membro.email}</span>
                  </div>
                  <div className={styles.colRole}>
                    <span className={getRoleBadgeClass(membro.role)}>
                      {USER_ROLE_LABEL[membro.role]}
                    </span>
                  </div>
                  <div className={styles.colActions}>
                    <button
                      type="button"
                      className={styles.removeButton}
                      onClick={() => {
                        setErroRemocao(null);
                        setMembroRemover(membro);
                      }}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className={styles.tableFooter}>
            <span className={styles.footerText}>
              Mostrando <strong>{equipe.length}</strong> de <strong>{equipe.length}</strong> membros da equipa
            </span>
            <div className={styles.pagination}>
              <button type="button" className={styles.pageBtn} disabled>
                &lt;
              </button>
              <button type="button" className={`${styles.pageBtn} ${styles.pageBtnActive}`}>
                1
              </button>
              <button type="button" className={styles.pageBtn} disabled>
                &gt;
              </button>
            </div>
          </div>
        </div>
      </section>

      <TeamMemberDialog
        open={dialogAberto}
        onClose={() => setDialogAberto(false)}
        onCreated={membroCriado}
      />

      <ConfirmDialog
        open={membroRemover !== null}
        title="Remover membro da equipe"
        description={
          <p>
            {membroRemover
              ? `${membroRemover.name} perderá o acesso ao PassFlow imediatamente. Esta ação não pode ser desfeita.`
              : ''}
          </p>
        }
        confirmLabel="Remover membro"
        loadingLabel="Removendo..."
        loading={removendo}
        error={erroRemocao}
        onConfirm={confirmarRemocao}
        onClose={() => {
          if (!removendo) setMembroRemover(null);
        }}
      />
    </main>
  );
}