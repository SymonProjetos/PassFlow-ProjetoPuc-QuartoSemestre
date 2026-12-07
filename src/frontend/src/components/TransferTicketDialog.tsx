'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AxiosError } from 'axios';
import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { transferTicketApi } from '@/api/tickets/transfer-ticket.api';
import { emailField } from '@/utils/constants/zod-fields.constant';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { Ticket } from '@/utils/types/ticket.type';
import { Alert } from './Alert';
import { Button } from './Button';
import { Field } from './Field';
import styles from './TransferTicketDialog.module.css';

interface TransferTicketFormValues {
  recipientEmail: string;
}

export interface TransferTicketDialogProps {
  open: boolean;
  ticketId: string;
  eventTitle?: string;
  sectorName?: string;
  seatId?: string | null;
  currentUserEmail?: string | null;
  onClose: () => void;
  onTransferred: (updatedTicket: Ticket, recipientEmail: string) => void;
}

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

/**
 * RF-115 + RF-120 — Diálogo de transferência de titularidade do ingresso.
 * Valida o e-mail com `react-hook-form` + `zod` (espelhando `TransferTicketDto`),
 * avisa sobre a invalidação imediata do QR Code atual e informa que o destinatário
 * receberá a notificação automática por e-mail.
 */
export function TransferTicketDialog({
  open,
  ticketId,
  eventTitle,
  sectorName,
  seatId,
  currentUserEmail,
  onClose,
  onTransferred,
}: TransferTicketDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [erroApi, setErroApi] = useState<string | null>(null);

  const schema = useMemo(() => {
    const normalizedOwner = currentUserEmail?.trim().toLowerCase() ?? '';
    return z.object({
      recipientEmail: emailField().refine(
        (valor) => !normalizedOwner || valor.trim().toLowerCase() !== normalizedOwner,
        { message: 'Você não pode transferir um ingresso para o seu próprio e-mail' },
      ),
    });
  }, [currentUserEmail]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransferTicketFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { recipientEmail: '' },
  });

  useEffect(() => {
    if (!open) {
      reset({ recipientEmail: '' });
      setErroApi(null);
      return;
    }

    const dialog = dialogRef.current;
    if (!dialog) return;

    const supportsNativeModal = typeof dialog.showModal === 'function';

    if (supportsNativeModal) {
      if (!dialog.open) {
        dialog.showModal();
      }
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
  }, [open, isSubmitting, onClose, reset]);

  if (!open) return null;

  async function onSubmit({ recipientEmail }: TransferTicketFormValues) {
    setErroApi(null);
    const normalizedEmail = recipientEmail.trim();
    try {
      const updatedTicket = await transferTicketApi(ticketId, {
        recipientEmail: normalizedEmail,
      });
      onTransferred(updatedTicket, normalizedEmail);
    } catch (error: unknown) {
      setErroApi(getTransferErrorMessage(error));
    }
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current && !isSubmitting) {
      onClose();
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
        <div className={styles.header}>
          <div>
            <h2 className={styles.title} id={titleId}>
              Transferir ingresso
            </h2>
            <p className={styles.subtitle}>
              Envie a titularidade desta entrada para outra pessoa cadastrada no PassFlow.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Fechar diálogo"
            disabled={isSubmitting}
            onClick={onClose}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>

        {eventTitle || sectorName || seatId ? (
          <div className={styles.ticketSummary}>
            {eventTitle ? (
              <span>
                <strong>Evento:</strong> {eventTitle}
              </span>
            ) : null}
            {sectorName ? (
              <span>
                <strong>Setor:</strong> {sectorName}
              </span>
            ) : null}
            {seatId ? (
              <span>
                <strong>Assento:</strong> {seatId}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className={styles.warningBox}>
          <p className={styles.warningTitle}>
            <i className="bi bi-exclamation-triangle" aria-hidden="true" />
            Atenção: esta ação é definitiva
          </p>
          <ul className={styles.warningList}>
            <li>O QR Code atual será invalidado imediatamente e um novo código será emitido.</li>
            <li>O ingresso sairá da sua carteira assim que a transferência for confirmada.</li>
            <li>
              O destinatário precisa possuir conta no PassFlow e receberá um e-mail automático de
              confirmação.
            </li>
          </ul>
        </div>

        {erroApi ? <Alert variant="error">{erroApi}</Alert> : null}

        <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field
            label="E-mail do destinatário"
            type="email"
            autoComplete="email"
            placeholder="amigo@email.com"
            hint="Use o mesmo e-mail com o qual o destinatário criou conta no PassFlow"
            error={errors.recipientEmail?.message}
            disabled={isSubmitting}
            {...register('recipientEmail')}
          />

          <div className={styles.actions}>
            <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? 'Transferindo...' : 'Confirmar transferência'}
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

