'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getEventApi } from '@/api/event/get-event.api';
import { listMyOrdersApi } from '@/api/orders/list-my-orders.api';
import { refundOrderApi } from '@/api/orders/refund-order.api';
import { listMyTicketsApi } from '@/api/tickets/list-my-tickets.api';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { getEventExpirationMs, isEventEnded } from '@/utils/helpers/event-date.helper';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import { formatDate } from '@/utils/helpers/format-date.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { EventSummary } from '@/utils/types/event.type';
import { ORDER_STATUS_LABEL, OrderStatus, type Order } from '@/utils/types/order.type';
import { TicketStatus, type Ticket } from '@/utils/types/ticket.type';
import { TicketQrModal } from './TicketQrModal';
import { WalletTransferModal } from './WalletTransferModal';
import {
  getDateStubParts,
  getGroupLocationInfo,
  groupTickets,
  type TicketGroup,
} from './wallet-ticket.helper';
import styles from './WalletPage.module.css';

async function loadEventsMap(
  tickets: Ticket[],
  orders: Order[],
): Promise<Record<string, EventSummary>> {
  const uniqueIds = Array.from(
    new Set(
      [
        ...tickets.map((ticket) => ticket.eventId),
        ...orders.flatMap((order) => order.items.map((item) => item.eventId)),
      ].filter(Boolean),
    ),
  );

  const results = await Promise.all(
    uniqueIds.map(async (eventId) => {
      const event = await Promise.resolve(getEventApi<EventSummary>(eventId)).catch(() => null);
      return event ? ([eventId, event] as const) : null;
    }),
  );

  const map: Record<string, EventSummary> = {};
  for (const entry of results) {
    if (entry) {
      map[entry[0]] = entry[1];
    }
  }
  return map;
}

export function WalletPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const veioDeTransferencia = searchParams.get('transferido') === '1';
  const abaInicial = searchParams.get('aba') === 'pedidos' ? 'orders' : 'tickets';

  const [activeTab, setActiveTab] = useState<'tickets' | 'orders'>(abaInicial);
  const [ticketFilter, setTicketFilter] = useState<'active' | 'past'>('active');
  const [now, setNow] = useState(() => Date.now());
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [eventsById, setEventsById] = useState<Record<string, EventSummary>>({});

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [qrModalGroup, setQrModalGroup] = useState<TicketGroup | null>(null);
  const [transferModalGroup, setTransferModalGroup] = useState<TicketGroup | null>(null);
  const [pedidoParaReembolsar, setPedidoParaReembolsar] = useState<Order | null>(null);
  const [reembolsando, setReembolsando] = useState(false);
  const [erroReembolso, setErroReembolso] = useState<string | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (modo: 'inicial' | 'silencioso' = 'inicial') => {
    if (modo === 'inicial') {
      setIsLoading(true);
      setErrorMessage(null);
    }
    try {
      const [userTickets, userOrders] = await Promise.all([
        listMyTicketsApi(),
        listMyOrdersApi(),
      ]);
      const mapaEventos = await loadEventsMap(userTickets, userOrders);
      setTickets(userTickets);
      setOrders(userOrders);
      setEventsById(mapaEventos);

      if (modo === 'inicial') {
        const ticketOrderIds = new Set(userTickets.map((t) => t.orderId));
        const hasPaidOrderWithoutTickets = userOrders.some(
          (o) => o.status === OrderStatus.PAID && !ticketOrderIds.has(o.id),
        );
        if (hasPaidOrderWithoutTickets) {
          refreshTimerRef.current = setTimeout(() => {
            void loadData('silencioso');
          }, 1200);
        }
      }
    } catch (err) {
      if (modo === 'inicial') {
        setErrorMessage(getRequestErrorMessage(err, 'Erro ao carregar dados da carteira'));
      }
    } finally {
      if (modo === 'inicial') {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadData('inicial');
    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, [loadData]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    let nextExpiryMs: number | null = null;
    for (const ticket of tickets) {
      if (ticket.status !== TicketStatus.VALID) continue;
      const expiryMs = getEventExpirationMs(eventsById[ticket.eventId]);
      if (expiryMs !== null && expiryMs > now) {
        if (nextExpiryMs === null || expiryMs < nextExpiryMs) {
          nextExpiryMs = expiryMs;
        }
      }
    }
    if (nextExpiryMs === null) return;
    const delay = nextExpiryMs - now;
    if (delay > 2_147_483_647) return;

    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [eventsById, now, tickets]);

  const { activeTickets, pastTickets } = useMemo(() => {
    const active: Ticket[] = [];
    const past: Ticket[] = [];
    for (const ticket of tickets) {
      const isTicketActive =
        ticket.status === TicketStatus.VALID && !isEventEnded(eventsById[ticket.eventId], now);
      if (isTicketActive) active.push(ticket);
      else past.push(ticket);
    }
    return { activeTickets: active, pastTickets: past };
  }, [eventsById, now, tickets]);

  const activeGroups = useMemo(
    () => groupTickets(activeTickets, eventsById, true),
    [activeTickets, eventsById],
  );
  const pastGroups = useMemo(
    () => groupTickets(pastTickets, eventsById, false),
    [eventsById, pastTickets],
  );
  const visibleGroups = ticketFilter === 'active' ? activeGroups : pastGroups;

  async function confirmarReembolso() {
    if (!pedidoParaReembolsar) return;
    setReembolsando(true);
    setErroReembolso(null);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const atualizado = await refundOrderApi(pedidoParaReembolsar.id);
      setOrders((atuais) =>
        atuais.map((item) => (item.id === atualizado.id ? atualizado : item)),
      );
      setPedidoParaReembolsar(null);
      setSuccessMessage(
        'Reembolso confirmado! Os ingressos deste pedido serão cancelados em instantes e você receberá a confirmação por e-mail.',
      );
      await loadData('silencioso');
      refreshTimerRef.current = setTimeout(() => {
        void loadData('silencioso');
      }, 1500);
    } catch (err) {
      setErroReembolso(getRequestErrorMessage(err, 'Erro ao solicitar reembolso do pedido.'));
    } finally {
      setReembolsando(false);
    }
  }

  const getOrderStatusBadge = (status: OrderStatus) => {
    const label = ORDER_STATUS_LABEL[status] ?? status;
    switch (status) {
      case OrderStatus.PAID:
        return <span className={`${styles.badge} ${styles.badgeValid}`}>{label}</span>;
      case OrderStatus.PENDING_PAYMENT:
        return <span className={`${styles.badge} ${styles.badgePending}`}>{label}</span>;
      case OrderStatus.CANCELLED:
        return <span className={`${styles.badge} ${styles.badgeCancelled}`}>{label}</span>;
      case OrderStatus.REFUNDED:
        return <span className={`${styles.badge} ${styles.badgeUsed}`}>{label}</span>;
      default:
        return <span className={styles.badge}>{label}</span>;
    }
  };

  if (isLoading) {
    return (
      <main className={styles.page}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.heading}>Meus Ingressos</h1>
            <p className={styles.lead}>Carregando seus ingressos e compras...</p>
          </div>
        </header>
      </main>
    );
  }

  const avisoTransferenciaUrl =
    !successMessage && veioDeTransferencia
      ? 'Ingresso transferido com sucesso! O QR Code anterior foi invalidado e o destinatário receberá um aviso por e-mail.'
      : null;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Meus Ingressos</h1>
          <p className={styles.lead}>
            Gerencie seus ingressos e acesse os QR Codes para entrada.
          </p>
        </div>

        <div className={styles.headerControls}>
          <div className={styles.segmentedControl} role="group" aria-label="Filtrar ingressos">
            <button
              type="button"
              aria-pressed={activeTab === 'tickets' && ticketFilter === 'active'}
              className={`${styles.segmentButton} ${activeTab === 'tickets' && ticketFilter === 'active' ? styles.segmentActive : ''}`.trim()}
              onClick={() => {
                setActiveTab('tickets');
                setTicketFilter('active');
              }}
            >
              Próximos
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'tickets' && ticketFilter === 'past'}
              className={`${styles.segmentButton} ${activeTab === 'tickets' && ticketFilter === 'past' ? styles.segmentActive : ''}`.trim()}
              onClick={() => {
                setActiveTab('tickets');
                setTicketFilter('past');
              }}
            >
              Passados
            </button>
          </div>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            className={`${styles.ordersTabButton} ${activeTab === 'orders' ? styles.ordersTabActive : ''}`.trim()}
            onClick={() => setActiveTab('orders')}
          >
            <i className="bi bi-receipt" aria-hidden="true" />
            <span>Histórico de Pedidos</span>
          </button>
        </div>
      </header>

      {errorMessage ? (
        <div className={styles.alertBox}>
          <Alert variant="error">{errorMessage}</Alert>
        </div>
      ) : null}

      {successMessage || avisoTransferenciaUrl ? (
        <div className={styles.alertBox}>
          <Alert variant="success">{successMessage ?? avisoTransferenciaUrl}</Alert>
        </div>
      ) : null}

      {/* ABA 1: MEUS INGRESSOS (RF-113, RF-114, RF-115) */}
      {activeTab === 'tickets' && (
        <section aria-label="Lista de ingressos">
          {tickets.length === 0 ? (
            <div className={styles.emptyState}>
              <i className={`bi bi-ticket-perforated ${styles.emptyIcon}`} aria-hidden="true" />
              <h2 className={styles.emptyTitle}>Nenhum ingresso encontrado</h2>
              <p className={styles.emptyText}>
                Você ainda não possui ingressos na sua carteira digital.
              </p>
              <div className={styles.emptyAction}>
                <Link href={AppRoutes.HOME}>
                  <Button variant="primary">Explorar Catálogo de Eventos</Button>
                </Link>
              </div>
            </div>
          ) : visibleGroups.length === 0 ? (
            <div className={styles.emptyState}>
              <i className={`bi bi-ticket-perforated ${styles.emptyIcon}`} aria-hidden="true" />
              <h2 className={styles.emptyTitle}>
                {ticketFilter === 'active'
                  ? 'Nenhum ingresso próximo encontrado'
                  : 'Nenhum ingresso passado encontrado'}
              </h2>
              <p className={styles.emptyText}>
                {ticketFilter === 'active'
                  ? 'Você não possui ingressos ativos para eventos futuros ou em andamento.'
                  : 'Você ainda não possui ingressos utilizados, cancelados ou de eventos encerrados.'}
              </p>
              {ticketFilter === 'active' ? (
                <div className={styles.emptyAction}>
                  <Link href={AppRoutes.HOME}>
                    <Button variant="primary">Explorar Catálogo de Eventos</Button>
                  </Link>
                </div>
              ) : null}
            </div>
          ) : (
            <div className={styles.ticketList}>
              {visibleGroups.map((group) => {
                const firstTicket = group.tickets[0];
                const stub = getDateStubParts(group.event?.startsAt ?? firstTicket.createdAt);
                const locationInfo = getGroupLocationInfo(group);
                const count = group.tickets.length;
                const venueLabel = group.event?.venue
                  ? `${group.event.venue.name} - ${group.event.venue.city}`
                  : `Emitido em ${formatDate(firstTicket.createdAt)}`;

                return (
                  <article
                    key={group.key}
                    className={`${styles.ticketCard} ${!group.isActive ? styles.ticketCardPast : ''}`.trim()}
                  >
                    <div className={styles.dateStub}>
                      <span className={styles.stubMonth}>{stub.month}</span>
                      <strong className={styles.stubDay}>{stub.day}</strong>
                      <span className={styles.stubYear}>{stub.year}</span>
                      <span className={styles.stubTime}>
                        <i className="bi bi-clock" aria-hidden="true" />
                        <span>{stub.time}</span>
                      </span>
                    </div>

                    <div className={styles.cardBody}>
                      <div className={styles.cardHeader}>
                        <h2 className={styles.eventTitle}>
                          {group.event?.title ?? 'Ingresso PassFlow'}
                        </h2>
                        <p className={styles.venueRow}>
                          <i className="bi bi-geo-alt-fill" aria-hidden="true" />
                          <span>{venueLabel}</span>
                        </p>
                      </div>

                      <div className={styles.detailsBox}>
                        <div className={styles.detailRow}>
                          <span className={styles.detailLabel}>{locationInfo.label}</span>
                          <strong className={styles.detailValue}>{locationInfo.value}</strong>
                        </div>
                        <div className={styles.detailRow}>
                          <span className={styles.detailLabel}>QUANTIDADE</span>
                          <strong className={styles.detailValue}>
                            {count} {count === 1 ? 'Ingresso' : 'Ingressos'}
                          </strong>
                        </div>
                      </div>

                      {group.isActive ? (
                        <div className={styles.actionsRow}>
                          <button
                            type="button"
                            className={styles.qrButton}
                            onClick={() => {
                              setErrorMessage(null);
                              setSuccessMessage(null);
                              setQrModalGroup(group);
                            }}
                          >
                            Abrir QR Code
                          </button>
                          <button
                            type="button"
                            className={styles.transferButton}
                            onClick={() => {
                              setErrorMessage(null);
                              setSuccessMessage(null);
                              setTransferModalGroup(group);
                            }}
                          >
                            Transferir Ingresso
                          </button>
                        </div>
                      ) : (
                        <button type="button" className={styles.unavailableButton} disabled>
                          QR Code Indisponível
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ABA 2: HISTÓRICO DE PEDIDOS E REEMBOLSO (RF-116 e RF-120) */}
      {activeTab === 'orders' && (
        <section aria-label="Histórico de pedidos">
          {orders.length === 0 ? (
            <div className={styles.emptyState}>
              <i className={`bi bi-bag-x ${styles.emptyIcon}`} aria-hidden="true" />
              <h2 className={styles.emptyTitle}>Nenhuma compra realizada</h2>
              <p className={styles.emptyText}>Você ainda não possui pedidos registrados.</p>
              <div className={styles.emptyAction}>
                <Link href={AppRoutes.CHECKOUT}>
                  <Button variant="primary">Iniciar uma Compra</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div>
              {orders.map((order) => (
                <div key={order.id} className={styles.orderCard}>
                  <div className={styles.orderHeader}>
                    <div>
                      <span className={styles.orderId}>Pedido #{order.id}</span>
                      <div className={styles.orderDate}>
                        Realizado em: {formatDate(order.createdAt)}
                        {order.paidAt ? ` · Pago em: ${formatDate(order.paidAt)}` : ''}
                      </div>
                    </div>
                    {getOrderStatusBadge(order.status)}
                  </div>

                  {order.items.length > 0 ? (
                    <ul className={styles.orderItemsList} aria-label={`Itens do pedido ${order.id}`}>
                      {order.items.map((item, idx) => {
                        const evento = eventsById[item.eventId];
                        const setor = evento?.sectors?.find((s) => s.id === item.sectorId);
                        const nomeEvento = evento?.title ?? item.eventId;
                        const nomeSetor = setor?.name ?? item.sectorId;

                        return (
                          <li
                            key={`${order.id}-${item.sectorId}-${item.seatId ?? idx}`}
                            className={styles.orderItemRow}
                          >
                            <div>
                              <p className={styles.orderItemEvent}>{nomeEvento}</p>
                              <p className={styles.orderItemDetails}>
                                Setor: {nomeSetor}
                                {item.seatId ? ` · Assento ${item.seatId}` : ''}
                                {` · Quantidade: ${item.quantity}`}
                                {evento?.startsAt ? ` · Data: ${formatDate(evento.startsAt)}` : ''}
                              </p>
                            </div>
                            <p className={styles.orderItemSubtotal}>
                              {formatCurrency(item.unitPriceCents * item.quantity)}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}

                  <div className={styles.orderBody}>
                    <div>
                      <div className={styles.orderSummaryText}>
                        Quantidade de itens:{' '}
                        <strong>{order.items.reduce((acc, it) => acc + it.quantity, 0)}</strong>
                      </div>
                      <div className={styles.orderTotal}>
                        Total: {formatCurrency(order.totalCents)}
                      </div>
                      {order.status === OrderStatus.REFUNDED ? (
                        <p className={styles.refundedNote}>
                          Estorno concluído. Os ingressos vinculados a este pedido são cancelados
                          automaticamente.
                        </p>
                      ) : null}
                    </div>

                    <div>
                      {order.status === OrderStatus.PAID ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setErroReembolso(null);
                            setPedidoParaReembolsar(order);
                          }}
                        >
                          <i
                            className="bi bi-arrow-counterclockwise"
                            aria-hidden="true"
                            style={{ marginRight: 6 }}
                          />
                          Solicitar Reembolso
                        </Button>
                      ) : null}

                      {order.status === OrderStatus.PENDING_PAYMENT && order.paymentUrl ? (
                        <a href={order.paymentUrl} target="_blank" rel="noopener noreferrer">
                          <Button variant="primary">Continuar Pagamento</Button>
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Modal de leitura de QR Code */}
      <TicketQrModal group={qrModalGroup} onClose={() => setQrModalGroup(null)} />

      {/* Modal de transferência em etapas (RF-115) */}
      <WalletTransferModal
        group={transferModalGroup}
        currentUserEmail={user?.email}
        onClose={() => setTransferModalGroup(null)}
        onTransferred={(transferredIds) => {
          setTickets((atuais) => atuais.filter((t) => !transferredIds.includes(t.id)));
          void loadData('silencioso');
        }}
      />

      {/* Diálogo de confirmação de reembolso (RF-116) */}
      <ConfirmDialog
        open={Boolean(pedidoParaReembolsar)}
        title="Solicitar cancelamento e reembolso"
        confirmLabel="Confirmar reembolso"
        loadingLabel="Estornando..."
        cancelLabel="Voltar"
        variant="danger"
        loading={reembolsando}
        error={erroReembolso}
        onConfirm={() => void confirmarReembolso()}
        onClose={() => {
          if (!reembolsando) {
            setPedidoParaReembolsar(null);
            setErroReembolso(null);
          }
        }}
        description={
          pedidoParaReembolsar ? (
            <>
              <p>
                Confirma o cancelamento do <strong>Pedido #{pedidoParaReembolsar.id}</strong> (
                <strong>{formatCurrency(pedidoParaReembolsar.totalCents)}</strong>)? Esta ação não
                pode ser desfeita. O valor será estornado na sua forma de pagamento original.
              </p>
              <ul>
                <li>
                  Permitido até <strong>24 horas</strong> antes do evento e somente quando nenhum
                  ingresso foi utilizado na portaria.
                </li>
                <li>Os ingressos vinculados serão cancelados em instantes na sua carteira.</li>
                <li>Você receberá a confirmação do reembolso por e-mail.</li>
              </ul>
            </>
          ) : null
        }
      />
    </main>
  );
}
