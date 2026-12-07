'use client';

import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { Logo } from '@/components/Logo';
import {
  formatModalEventDate,
  formatTicketCode,
  getTicketOptionLabel,
  parseSeatCode,
  type TicketGroup,
} from './wallet-ticket.helper';
import styles from './WalletModals.module.css';

export interface TicketQrModalProps {
  group: TicketGroup | null;
  onClose: () => void;
}

export function TicketQrModal({ group, onClose }: TicketQrModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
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
      if (!supportsNativeModal && event.key === 'Escape') {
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
  }, [group, onClose]);

  if (!group || group.tickets.length === 0) return null;

  const safeIndex = Math.min(activeIndex, group.tickets.length - 1);
  const currentTicket = group.tickets[safeIndex];
  const parsedSeat = parseSeatCode(currentTicket.seatId);
  const subtitleDetail = parsedSeat
    ? `Fila ${parsedSeat.row} - Nº ${parsedSeat.number}`
    : currentTicket.seatId
      ? `${group.sectorName} - ${currentTicket.seatId}`
      : group.sectorName;
  const formattedDate = formatModalEventDate(group.event?.startsAt ?? currentTicket.createdAt);

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) {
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
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      <div className={styles.panel}>
        <div className={styles.logoWrap}>
          <Logo size="small" href="" />
        </div>

        <h2 className={styles.modalTitle} id={titleId}>
          {group.event?.title ?? 'Ingresso PassFlow'}
        </h2>
        <p className={styles.modalSubtitle}>
          {formattedDate} - {subtitleDetail}
        </p>

        {group.tickets.length > 1 ? (
          <div className={styles.ticketSwitcher} role="group" aria-label="Selecionar ingresso do QR Code">
            {group.tickets.map((ticket, index) => (
              <button
                key={ticket.id}
                type="button"
                className={`${styles.switcherPill} ${index === safeIndex ? styles.switcherPillActive : ''}`.trim()}
                aria-pressed={index === safeIndex}
                onClick={() => setActiveIndex(index)}
              >
                {getTicketOptionLabel(ticket, group.sectorName, index)}
              </button>
            ))}
          </div>
        ) : null}

        <div className={styles.qrFrame}>
          <QRCodeSVG
            value={currentTicket.code}
            size={196}
            level="M"
            marginSize={2}
            fgColor="#002e62"
            bgColor="#ffffff"
            role="img"
            aria-label="QR Code de acesso ao evento"
          />
        </div>

        <div className={styles.codeBox}>
          <span className={styles.codeLabel}>CÓDIGO DO INGRESSO</span>
          <strong className={styles.codeValue}>{formatTicketCode(currentTicket.code)}</strong>
        </div>

        <p className={styles.qrHint}>
          Apresente este código com o brilho da tela no máximo para facilitar a leitura na portaria.
        </p>

        <button type="button" className={styles.primaryBtn} onClick={onClose}>
          Fechar
        </button>
      </div>
    </dialog>
  );
}
