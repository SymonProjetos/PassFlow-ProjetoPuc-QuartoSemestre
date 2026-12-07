'use client';

import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import styles from './TicketQrCode.module.css';

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
});

interface TicketQrCodeProps {
    code: string;
    size?: number;
}


export function TicketQrCode({ code, size = 220 }: TicketQrCodeProps) {
    const [horarioAoVivo, setHorarioAoVivo] = useState<string>('--:--:--');

    useEffect(() => {
        const atualizarRelogio = () => {
            setHorarioAoVivo(timeFormatter.format(new Date()));
        };

        atualizarRelogio();
        const timerId = window.setInterval(atualizarRelogio, 1000);

        return () => {
            window.clearInterval(timerId);
        };
    }, []);

    return (
        <div className={styles.wrapper}>
            <div className={styles.liveBadge}>
                <span className={styles.pulseDot} aria-hidden="true" />
                <span>Ingresso ativo ao vivo</span>
            </div>

            <div className={styles.qrFrame}>
                <QRCodeSVG
                    value={code}
                    size={size}
                    level="M"
                    marginSize={4}
                    fgColor="#002e62"
                    bgColor="#ffffff"
                    role="img"
                    aria-label="QR Code de acesso ao evento"
                />
            </div>

            <div className={styles.antiPrintTrack} aria-hidden="true">
                <div className={styles.antiPrintBar} />
            </div>

            <p className={styles.clock} aria-live="off">
                Horário oficial: {horarioAoVivo}
            </p>

            <p className={styles.hint}>
                Apresente esta tela aberta na portaria. Capturas de tela não garantem acesso.
            </p>
        </div>
    );
}