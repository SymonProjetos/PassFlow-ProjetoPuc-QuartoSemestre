'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { createTeamMemberApi } from '@/api/user/create-team-member.api';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { emailField, nameField } from '@/utils/constants/zod-fields.constant';
import { USER_ROLE_LABEL, UserRole } from '@/utils/enums/user-role.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { TeamMember, TeamMemberRole } from '@/utils/types/auth.type';
import styles from './TeamMemberDialog.module.css';

/** Perfis que o organizador pode atribuir (espelha ORGANIZER_ASSIGNABLE_ROLES no backend). */
const ASSIGNABLE_ROLES: TeamMemberRole[] = [
  UserRole.ORG_ADMIN,
  UserRole.GATE_OPERATOR,
  UserRole.BOX_OFFICE,
];

const formSchema = z.object({
  name: nameField(),
  email: emailField(),
  role: z.enum(ASSIGNABLE_ROLES, { message: 'Selecione uma função' }),
});
type FormData = z.infer<typeof formSchema>;

interface TeamMemberDialogProps {
  open: boolean;
  onClose: () => void;
  /** Chamado quando um membro é criado, para a tela recarregar a lista. */
  onCreated: (member: TeamMember) => void;
}

/**
 * Modal "Novo Membro da Equipe" (RF-101). Depois de criar, mostra as credenciais
 * de acesso geradas uma única vez, para o organizador repassar ao colaborador.
 */
export function TeamMemberDialog({ open, onClose, onCreated }: TeamMemberDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [erro, setErro] = useState<string | null>(null);
  const [credenciais, setCredenciais] = useState<{ email: string; senha: string } | null>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', role: '' as unknown as TeamMemberRole },
  });
  const enviando = form.formState.isSubmitting;

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const supportsNativeModal = typeof dialog.showModal === 'function';
    if (supportsNativeModal) {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    // Começa sempre no formulário limpo, mesmo reabrindo após um cadastro.
    setErro(null);
    setCredenciais(null);
    form.reset({ name: '', email: '', role: '' as unknown as TeamMemberRole });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!supportsNativeModal && event.key === 'Escape' && !enviando) {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
    };
    // form é estável entre renders; recriar o efeito a cada render reabriria o modal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current && !enviando) onClose();
  }

  async function adicionar(dados: FormData) {
    setErro(null);
    try {
      const criado = await createTeamMemberApi(dados);
      onCreated({
        id: criado.id,
        name: criado.name,
        email: criado.email,
        role: criado.role,
        createdAt: criado.createdAt,
      });
      setCredenciais({ email: criado.email, senha: criado.temporaryPassword });
    } catch (error) {
      setErro(getRequestErrorMessage(error, 'Não foi possível adicionar o membro.'));
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!enviando) onClose();
      }}
      onClick={handleBackdropClick}
    >
      <div className={styles.panel}>
        {credenciais ? (
          <div className={styles.success}>
            <span className={styles.successIcon} aria-hidden="true">
              <i className="bi bi-check-lg" />
            </span>
            <h2 className={styles.successTitle} id={titleId}>
              Membro adicionado!
            </h2>
            <p className={styles.successText}>
              Envie estas credenciais de acesso ao colaborador. A senha temporária é exibida
              apenas agora — ele poderá trocá-la no primeiro acesso.
            </p>
            <dl className={styles.credentials}>
              <div>
                <dt>E-mail</dt>
                <dd>{credenciais.email}</dd>
              </div>
              <div>
                <dt>Senha temporária</dt>
                <dd className={styles.password}>{credenciais.senha}</dd>
              </div>
            </dl>
            <Button type="button" onClick={onClose}>
              Concluir
            </Button>
          </div>
        ) : (
          <>
            <div className={styles.header}>
              <h2 className={styles.title} id={titleId}>
                Novo membro da equipe
              </h2>
              <button
                type="button"
                className={styles.closeButton}
                aria-label="Fechar"
                disabled={enviando}
                onClick={onClose}
              >
                <i className="bi bi-x-lg" aria-hidden="true" />
              </button>
            </div>

            {erro ? <Alert variant="error">{erro}</Alert> : null}

            <form onSubmit={form.handleSubmit(adicionar)} noValidate>
              <Field
                label="Nome completo"
                autoComplete="off"
                placeholder="Ex.: Ana Souza"
                error={form.formState.errors.name?.message}
                {...form.register('name')}
              />
              <Field
                label="E-mail"
                type="email"
                autoComplete="off"
                placeholder="ana.souza@email.com"
                error={form.formState.errors.email?.message}
                {...form.register('email')}
              />
              <Field
                label="Cargo / Permissões"
                type="select"
                defaultValue=""
                error={form.formState.errors.role?.message}
                {...form.register('role')}
              >
                <option value="" disabled>
                  Selecione uma função
                </option>
                {ASSIGNABLE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {USER_ROLE_LABEL[role]}
                  </option>
                ))}
              </Field>

              <div className={styles.actions}>
                <Button type="button" variant="secondary" disabled={enviando} onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" loading={enviando}>
                  {enviando ? 'Adicionando...' : 'Adicionar membro'}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
