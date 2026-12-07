'use client';

import { AxiosError } from 'axios';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getEventApi } from '@/api/event/get-event.api';
import { getTicketApi } from '@/api/tickets/get-ticket.api';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { TicketQrCode } from '@/components/TicketQrCode';
import { TransferTicketDialog } from '@/components/TransferTicketDialog';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { getEventExpirationMs, isEventEnded } from '@/utils/helpers/event-date.helper';
import { formatDate } from '@/utils/helpers/format-date.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { EventSummary } from '@/utils/types/event.type';
import { TICKET_STATUS_LABEL, TicketStatus, type Ticket } from '@/utils/types/ticket.type';
import styles from './TicketDetail.module.css';

function getTicketErrorMessage(error: unknown): string {
    if (error instanceof AxiosError) {
        if (error.response?.status === 403) {
            return 'Você não tem permissão para visualizar este ingresso. Se ele foi transferido, agora pertence ao novo titular.';
        }
        if (error.response?.status === 404) {
            return 'Ingresso não encontrado ou indisponível.';
        }
    }
    return getRequestErrorMessage(error, 'Não foi possível carregar os dados do ingresso.');
}

interface TicketDetailProps {
    ticketId?: string;
}

export function TicketDetail({ ticketId: propTicketId }: TicketDetailProps) {
    const router = useRouter();
    const { user } = useAuth();
    const params = useParams<{ id?: string }>();
    const ticketId = propTicketId ?? params.id ?? '';

    const [ticket, setTicket] = useState<Ticket | null>(null);
    const [evento, setEvento] = useState<EventSummary | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [atualizando, setAtualizando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [dialogoTransferenciaAberto, setDialogoTransferenciaAberto] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const buscarDados = useCallback(
        async (modo: 'inicial' | 'refresh') => {
            if (!ticketId) return;
            if (modo === 'inicial') setCarregando(true);
            else setAtualizando(true);
            setErro(null);

            try {
                const dadosTicket = await getTicketApi(ticketId);

                const dadosEvento = await getEventApi<EventSummary>(dadosTicket.eventId).catch(
                    () => null,
                );
                setTicket(dadosTicket);
                setEvento(dadosEvento);
            } catch (error: unknown) {
                if (
                    error instanceof AxiosError &&
                    (error.response?.status === 403 || error.response?.status === 404)
                ) {
                    setTicket(null);
                }
                setErro(getTicketErrorMessage(error));
            } finally {
                if (modo === 'inicial') setCarregando(false);
                else setAtualizando(false);
            }
        },
        [ticketId],
    );

    useEffect(() => {
        let ativo = true;
        if (!ticketId) {
            setCarregando(false);
            return;
        }

        setCarregando(true);
        setErro(null);

        getTicketApi(ticketId)
            .then(async (dadosTicket) => {
                const dadosEvento = await getEventApi<EventSummary>(dadosTicket.eventId).catch(
                    () => null,
                );
                if (!ativo) return;
                setTicket(dadosTicket);
                setEvento(dadosEvento);
            })
            .catch((error: unknown) => {
                if (!ativo) return;
                setTicket(null);
                setErro(getTicketErrorMessage(error));
            })
            .finally(() => {
                if (ativo) setCarregando(false);
            });

        const aoMudarVisibilidade = () => {
            if (document.visibilityState === 'visible') {
                setNow(Date.now());
                void buscarDados('refresh');
            }
        };

        document.addEventListener('visibilitychange', aoMudarVisibilidade);

        return () => {
            ativo = false;
            document.removeEventListener('visibilitychange', aoMudarVisibilidade);
        };
    }, [ticketId, buscarDados]);

    useEffect(() => {
        if (ticket?.status !== TicketStatus.VALID) return;
        const expiryMs = getEventExpirationMs(evento);
        if (expiryMs === null || expiryMs <= now) return;
        const delay = expiryMs - now;
        if (delay > 2_147_483_647) return;

        const timer = setTimeout(() => setNow(Date.now()), Math.max(0, delay));
        return () => clearTimeout(timer);
    }, [evento, now, ticket?.status]);

    const nomeSetor = useMemo(() => {
        if (!ticket) return '-';
        const setorEncontrado = evento?.sectors?.find((setor) => setor.id === ticket.sectorId);
        return setorEncontrado ? setorEncontrado.name : ticket.sectorId;
    }, [evento, ticket]);

    const eventEnded = isEventEnded(evento, now);
    const isTicketActive = ticket?.status === TicketStatus.VALID && !eventEnded;

    const classeBadge = isTicketActive
        ? styles.badgeValid
        : ticket?.status === TicketStatus.CANCELLED
            ? styles.badgeCancelled
            : styles.badgeUsed;

    return (
        <main className={styles.page}>
            <nav className={styles.breadcrumb} aria-label="Navegação secundária">
                <Link className={styles.backLink} href={AppRoutes.WALLET}>
                    <i className="bi bi-arrow-left" aria-hidden="true" />
                    Voltar para a carteira
                </Link>
            </nav>

            <header className={styles.header}>
                <div>
                    <h1 className={styles.heading}>
                        {evento ? evento.title : 'Ingresso digital'}
                    </h1>
                    <p className={styles.lead}>
                        {evento?.venue
                            ? `${formatDate(evento.startsAt)} · ${evento.venue.name} (${evento.venue.city})`
                            : 'Consulte o status e o QR Code de entrada do seu ingresso.'}
                    </p>
                </div>

                {ticket ? (
                    <div className={styles.refreshBox}>
                        <Button
                            type="button"
                            variant="secondary"
                            loading={atualizando}
                            disabled={carregando}
                            onClick={() => void buscarDados('refresh')}
                        >
                            Atualizar
                        </Button>
                    </div>
                ) : null}
            </header>

            {carregando ? <p className={styles.statusText}>Carregando ingresso...</p> : null}

            {!carregando && erro ? (
                <div className={styles.alertBox}>
                    <Alert variant="error">{erro}</Alert>
                </div>
            ) : null}

            {!carregando && ticket ? (
                <div className={styles.contentGrid}>
                    <section className={styles.infoCard} aria-label="Dados do ingresso">
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>Detalhes da entrada</h2>
                            <span className={`${styles.badge} ${classeBadge}`}>
                                {ticket.status === TicketStatus.VALID && eventEnded
                                    ? 'Encerrado'
                                    : TICKET_STATUS_LABEL[ticket.status]}
                            </span>
                        </div>

                        <dl className={styles.metaList}>
                            <div className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Evento</dt>
                                <dd className={styles.metaValue}>{evento?.title ?? ticket.eventId}</dd>
                            </div>

                            {evento ? (
                                <div className={styles.metaItem}>
                                    <dt className={styles.metaLabel}>Data e local</dt>
                                    <dd className={styles.metaValue}>
                                        {formatDate(evento.startsAt)} — {evento.venue.name}, {evento.venue.city}
                                    </dd>
                                </div>
                            ) : null}

                            <div className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Setor</dt>
                                <dd className={styles.metaValue}>{nomeSetor}</dd>
                            </div>

                            <div className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Assento</dt>
                                <dd className={styles.metaValue}>
                                    {ticket.seatId ? ticket.seatId : 'Pista / sem lugar marcado'}
                                </dd>
                            </div>

                            <div className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Emitido em</dt>
                                <dd className={styles.metaValue}>{formatDate(ticket.createdAt)}</dd>
                            </div>
                        </dl>

                        {isTicketActive ? (
                            <div className={styles.transferSection}>
                                <h3 className={styles.transferTitle}>Transferir titularidade</h3>
                                <p className={styles.transferText}>
                                    Comprou para um amigo ou não poderá comparecer? Repasse esta entrada para
                                    outra conta PassFlow. O QR Code atual deixa de valer imediatamente e o
                                    destinatário receberá um aviso por e-mail.
                                </p>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => setDialogoTransferenciaAberto(true)}
                                >
                                    <i className="bi bi-send" aria-hidden="true" />
                                    Transferir ingresso
                                </Button>
                            </div>
                        ) : null}
                    </section>

                    <aside className={styles.qrColumn} aria-label="Validação na portaria">
                        {isTicketActive ? (
                            <TicketQrCode code={ticket.code} />
                        ) : null}

                        {ticket.status === TicketStatus.VALID && eventEnded ? (
                            <div className={`${styles.statusNotice} ${styles.statusNoticeUsed}`}>
                                <i className={`bi bi-clock-history ${styles.statusIcon}`} aria-hidden="true" />
                                <h2 className={styles.statusTitle}>Evento encerrado</h2>
                                <p className={styles.statusDescription}>
                                    Este evento já passou do horário de término e o ingresso não está mais ativo para entrada.
                                </p>
                            </div>
                        ) : null}

                        {ticket.status === TicketStatus.USED ? (
                            <div className={`${styles.statusNotice} ${styles.statusNoticeUsed}`}>
                                <i className={`bi bi-check2-circle ${styles.statusIcon}`} aria-hidden="true" />
                                <h2 className={styles.statusTitle}>Ingresso já utilizado</h2>
                                <p className={styles.statusDescription}>
                                    {ticket.usedAt
                                        ? `Entrada validada na portaria em ${formatDate(ticket.usedAt)}.`
                                        : 'Este ingresso já teve a entrada validada na portaria.'}{' '}
                                    Por segurança, o QR Code não está mais disponível.
                                </p>
                            </div>
                        ) : null}

                        {ticket.status === TicketStatus.CANCELLED ? (
                            <div className={`${styles.statusNotice} ${styles.statusNoticeCancelled}`}>
                                <i className={`bi bi-x-circle ${styles.statusIcon}`} aria-hidden="true" />
                                <h2 className={styles.statusTitle}>Ingresso cancelado</h2>
                                <p className={styles.statusDescription}>
                                    Este ingresso foi cancelado e não autoriza a entrada no evento.
                                </p>
                            </div>
                        ) : null}
                    </aside>

                    <TransferTicketDialog
                        open={dialogoTransferenciaAberto}
                        ticketId={ticket.id}
                        eventTitle={evento?.title}
                        sectorName={nomeSetor}
                        seatId={ticket.seatId}
                        currentUserEmail={user?.email}
                        onClose={() => setDialogoTransferenciaAberto(false)}
                        onTransferred={() => {
                            setDialogoTransferenciaAberto(false);
                            router.replace(`${AppRoutes.WALLET}?transferido=1`);
                        }}
                    />
                </div>
            ) : null}
        </main>
    );
}
