'use client';

import { AxiosError } from 'axios';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { z } from 'zod';
import { transferTicketApi } from '@/api/tickets/transfer-ticket.api';
import { Alert } from '@/components/Alert';
import { emailField } from '@/utils/constants/zod-fields.constant';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import { getTicketOptionLabel, type TicketGroup } from './wallet-ticket.helper';
import styles from './WalletModals.module.css';

export interface WalletTransferModalProps {
  group: TicketGroup | null;
  currentUserEmail?: string | null;
  onClose: () => void;
  onTransferred: (transferredTicketIds: string[], recipientEmail: string) => void;
}

type TransferStep = 'select' | 'recipient' | 'success';

function getTransferErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const backendMessage = (error.response?.data as { message?: string | string[] } | undefined)
      ?.message;

    if (typeof backendMessage === 'string' && backendMessage.trim()) {
      return backendMessage;
    }

    if (status === 404) {
      return 'Destinatário não encontrado. Certifique-se de que o e-mail informado já possui conta no PassFlow.';
    }
    if (status === 403) {
      return 'Não foi possível transferir este ingresso. Confira se ele continua válido e se o e-mail não é o seu.';
    }
  }

  return getRequestErrorMessage(
    error,
    'Não foi possível concluir a transferência do ingresso. Tente novamente.',
  );
}

export function WalletTransferModal({
  group,
  currentUserEmail,
  onClose,
  onTransferred,
}: WalletTransferModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const [step, setStep] = useState<TransferStep>('select');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transferredCount, setTransferredCount] = useState(0);

  const schema = useMemo(() => {
    const normalizedOwner = currentUserEmail?.trim().toLowerCase() ?? '';
    return z.object({
      recipientEmail: emailField().refine(
        (valor) => !normalizedOwner || valor.trim().toLowerCase() !== normalizedOwner,
        { message: 'Você não pode transferir um ingresso para o seu próprio e-mail' },
      ),
    });
  }, [currentUserEmail]);

  useEffect(() => {
    if (!group) {
      setStep('select');
      setSelectedIds([]);
      setRecipientEmail('');
      setValidationError(null);
      setApiError(null);
      setIsSubmitting(false);
      setTransferredCount(0);
      return;
    }

    if (group.tickets.length > 1) {
      setStep('select');
      setSelectedIds([]);
    } else if (group.tickets.length === 1) {
      setStep('recipient');
      setSelectedIds([group.tickets[0].id]);
    }

    setRecipientEmail('');
    setValidationError(null);
    setApiError(null);
    setIsSubmitting(false);
    setTransferredCount(0);
  }, [group]);

  useEffect(() => {
    if (!group) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const supportsNativeModal = typeof dialog.showModal === 'function';
    if (supportsNativeModal) {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!supportsNativeModal && event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    };
  }, [group, isSubmitting, onClose]);

  if (!group) return null;

  const hasMultipleTickets = group.tickets.length > 1;
  const optionSubtitle = group.event?.venue?.name ?? group.event?.title ?? 'PassFlow';

  function toggleTicketSelection(ticketId: string) {
    setSelectedIds((current) =>
      current.includes(ticketId)
        ? current.filter((id) => id !== ticketId)
        : [...current, ticketId],
    );
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current && !isSubmitting) {
      onClose();
    }
  }

  async function handleConfirmTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    setApiError(null);

    const parsed = schema.safeParse({ recipientEmail });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Informe um e-mail válido');
      return;
    }

    const normalizedEmail = parsed.data.recipientEmail.trim();
    setIsSubmitting(true);

    const succeededIds: string[] = [];
    try {
      for (const ticketId of selectedIds) {
        await transferTicketApi(ticketId, { recipientEmail: normalizedEmail });
        succeededIds.push(ticketId);
      }
      setTransferredCount(succeededIds.length);
      setStep('success');
      onTransferred(succeededIds, normalizedEmail);
    } catch (error: unknown) {
      if (succeededIds.length > 0) {
        onTransferred(succeededIds, normalizedEmail);
        setSelectedIds((current) => current.filter((id) => !succeededIds.includes(id)));
      }
      setApiError(getTransferErrorMessage(error));
    } finally {
      setIsSubmitting(false);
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
        if (!isSubmitting) onClose();
      }}
      onClick={handleBackdropClick}
    >
      <div className={styles.panel}>
        {step === 'select' ? (
          <>
            <h2 className={styles.modalTitle} id={titleId}>
              Selecionar Ingressos
            </h2>
            <p className={styles.modalSubtitle}>Escolha quais ingressos deseja transferir.</p>

            <div className={styles.ticketOptionList}>
              {group.tickets.map((ticket, index) => {
                const checked = selectedIds.includes(ticket.id);
                const label = getTicketOptionLabel(ticket, group.sectorName, index);
                return (
                  <label
                    key={ticket.id}
                    className={`${styles.ticketOptionCard} ${checked ? styles.ticketOptionSelected : ''}`.trim()}
                  >
                    <input
                      type="checkbox"
                      className={styles.ticketCheckbox}
                      checked={checked}
                      onChange={() => toggleTicketSelection(ticket.id)}
                    />
                    <span className={styles.ticketOptionInfo}>
                      <span className={styles.ticketOptionTitle}>{label}</span>
                      <span className={styles.ticketOptionSubtitle}>{optionSubtitle}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              disabled={selectedIds.length === 0}
              onClick={() => {
                setValidationError(null);
                setApiError(null);
                setStep('recipient');
              }}
            >
              Continuar
            </button>
          </>
        ) : null}

        {step === 'recipient' ? (
          <>
            <div className={styles.iconBox} aria-hidden="true">
              <i className="bi bi-arrow-left-right" />
            </div>

            <h2 className={styles.modalTitle} id={titleId}>
              Destinatário
            </h2>
            <p className={styles.modalSubtitle}>
              {selectedIds.length > 1
                ? 'Insira o e-mail da pessoa que irá receber os ingressos selecionados.'
                : 'Insira o e-mail da pessoa que irá receber o ingresso selecionado.'}
            </p>

            {apiError ? (
              <div className={styles.alertWrap}>
                <Alert variant="error">{apiError}</Alert>
              </div>
            ) : null}

            <form className={styles.form} onSubmit={(event) => void handleConfirmTransfer(event)} noValidate>
              <div className={styles.inputGroup}>
                <input
                  type="email"
                  autoComplete="email"
                  className={styles.emailInput}
                  placeholder="E-mail do destinatário"
                  aria-label="E-mail do destinatário"
                  aria-invalid={Boolean(validationError)}
                  value={recipientEmail}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setRecipientEmail(event.target.value);
                    if (validationError) setValidationError(null);
                  }}
                />
                {validationError ? (
                  <span className={styles.fieldError} role="alert">
                    {validationError}
                  </span>
                ) : null}
              </div>

              <div className={styles.actionsColumn}>
                <button type="submit" className={styles.primaryBtn} disabled={isSubmitting}>
                  {isSubmitting ? 'Transferindo...' : 'Confirmar Transferência'}
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={isSubmitting}
                  onClick={() => {
                    if (hasMultipleTickets) {
                      setValidationError(null);
                      setApiError(null);
                      setStep('select');
                    } else {
                      onClose();
                    }
                  }}
                >
                  Voltar
                </button>
              </div>
            </form>
          </>
        ) : null}

        {step === 'success' ? (
          <>
            <div className={styles.successIconBox} aria-hidden="true">
              <i className="bi bi-check-lg" />
            </div>

            <h2 className={styles.modalTitle} id={titleId}>
              Transferência Concluída!
            </h2>
            <p className={styles.modalSubtitle}>
              {transferredCount > 1
                ? 'Os ingressos foram enviados com sucesso e serão removidos da sua conta.'
                : 'O ingresso foi enviado com sucesso e será removido da sua conta.'}
            </p>

            <button type="button" className={styles.secondaryBtn} onClick={onClose}>
              Fechar
            </button>
          </>
        ) : null}
      </div>
    </dialog>
  );
}
