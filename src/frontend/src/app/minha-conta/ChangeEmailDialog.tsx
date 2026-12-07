'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { requestEmailChangeApi } from '@/api/user/email-change.api';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { Field, PasswordField } from '@/components/Field';
import { emailField, requiredString } from '@/utils/constants/zod-fields.constant';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import styles from './ChangeEmailDialog.module.css';

const formSchema = z.object({
  newEmail: emailField(),
  currentPassword: requiredString('Informe a sua senha atual'),
});

type FormData = z.infer<typeof formSchema>;

interface ChangeEmailDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ChangeEmailDialog({ open, onClose }: ChangeEmailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { newEmail: '', currentPassword: '' },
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

    setErro(null);
    setEnviado(false);
    form.reset({ newEmail: '', currentPassword: '' });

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
  }, [open]);

  if (!open) return null;

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current && !enviando) onClose();
  }

  async function solicitarTroca(dados: FormData) {
    setErro(null);
    try {
      await requestEmailChangeApi(dados);
      setEnviado(true);
    } catch (error) {
      setErro(getRequestErrorMessage(error, 'Não foi possível solicitar a alteração de e-mail.'));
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
        {enviado ? (
          <div className={styles.success}>
            <span className={styles.successIcon} aria-hidden="true">
              <i className="bi bi-check-lg" />
            </span>
            <h2 className={styles.successTitle} id={titleId}>
              E-mail de confirmação enviado
            </h2>
            <p className={styles.successText}>
              Enviamos um link de verificação para o novo endereço digitado. Clique no link recebido para confirmar a alteração.
            </p>
            <Button type="button" onClick={onClose}>
              Entendi
            </Button>
          </div>
        ) : (
          <>
            <div className={styles.header}>
              <h2 className={styles.title} id={titleId}>
                Alterar e-mail de acesso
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

            <form onSubmit={form.handleSubmit(solicitarTroca)} noValidate>
              <Field
                label="Novo e-mail"
                type="email"
                autoComplete="off"
                placeholder="novo.email@exemplo.com"
                error={form.formState.errors.newEmail?.message}
                {...form.register('newEmail')}
              />

              <PasswordField
                label="Senha atual"
                autoComplete="current-password"
                placeholder="Digite a sua senha atual"
                error={form.formState.errors.currentPassword?.message}
                {...form.register('currentPassword')}
              />

              <div className={styles.actions}>
                <Button type="button" variant="secondary" disabled={enviando} onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" variant="accent" loading={enviando}>
                  {enviando ? 'Solicitando...' : 'Enviar confirmação'}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}

export default ChangeEmailDialog;