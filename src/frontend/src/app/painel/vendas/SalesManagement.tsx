'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { listOrganizerSalesApi } from '@/api/dashboard/list-organizer-sales.api';
import { Alert } from '@/components/Alert';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { OrganizerSalesResponse, SaleOrderRecord } from '@/utils/types/dashboard.type';
import styles from './SalesManagement.module.css';

const PAGE_SIZE = 10;

const numberFormatter = new Intl.NumberFormat('pt-BR');
const trendFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const dateOnlyFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

const timeOnlyFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

type DisplayOrderStatus = 'completed' | 'processing' | 'pending' | 'cancelled' | 'refunded';

function getDisplayStatus(order: SaleOrderRecord): DisplayOrderStatus {
  if (order.status === 'paid') return 'completed';
  if (order.status === 'pending_payment') {
    return order.paymentReference ? 'processing' : 'pending';
  }
  if (order.status === 'refunded') return 'refunded';
  return 'cancelled';
}

function displayStatusLabel(status: DisplayOrderStatus): string {
  if (status === 'completed') return 'Concluído';
  if (status === 'processing') return 'Em Processamento';
  if (status === 'pending') return 'Pendente';
  if (status === 'refunded') return 'Reembolsado';
  return 'Cancelado';
}

function displayStatusClass(status: DisplayOrderStatus): string {
  if (status === 'completed') return styles.statusCompleted;
  if (status === 'processing') return styles.statusProcessing;
  if (status === 'pending') return styles.statusPending;
  if (status === 'refunded') return styles.statusRefunded;
  return styles.statusCancelled;
}

function paymentMethodLabel(method: string): string {
  if (!method || method === 'unknown') return 'Não informado';
  if (method === 'pix') return 'PIX';
  if (method === 'card_credit') return 'Cartão de Crédito';
  if (method === 'card_debit') return 'Cartão de Débito';
  if (method === 'card_prepaid') return 'Cartão Pré-pago';
  if (method === 'boleto') return 'Boleto';
  if (method === 'card' || method === 'card_unknown') return 'Cartão';
  return method.replaceAll('_', ' ');
}

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : dateOnlyFormatter.format(date);
}

function formatOrderTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : timeOnlyFormatter.format(date);
}

function csvCell(value: string | number): string {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function downloadSalesCsv(items: SaleOrderRecord[]) {
  const header = [
    'Nº do Pedido',
    'Cliente',
    'E-mail',
    'Evento',
    'Ingresso',
    'Data/Hora',
    'Pagamento',
    'Valor Total',
    'Status',
  ];
  const rows = items.map((order) => {
    const status = displayStatusLabel(getDisplayStatus(order));
    const dateTime = `${formatOrderDate(order.createdAt)} ${formatOrderTime(order.createdAt)}`.trim();
    return [
      order.orderNumber,
      order.customer.name,
      order.customer.email,
      order.event.title,
      order.ticketLabel,
      dateTime,
      paymentMethodLabel(order.paymentMethod),
      (order.totalCents / 100).toFixed(2).replace('.', ','),
      status,
    ];
  });
  const content = [header, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `gestao-vendas-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function renderTrend(pct: number | null, fallbackText: string) {
  if (pct === null) {
    return <span className={styles.trendMuted}>{fallbackText}</span>;
  }
  const positive = pct >= 0;
  const formatted = trendFormatter.format(Math.abs(pct));
  return (
    <span className={positive ? styles.trendPositive : styles.trendNegative}>
      {positive ? `+${formatted}% este mês` : `↘ -${formatted}% este mês`}
    </span>
  );
}

interface OrderDetailsDialogProps {
  order: SaleOrderRecord | null;
  onClose: () => void;
}

function OrderDetailsDialog({ order, onClose }: OrderDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (!order) return;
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
  }, [order, onClose]);

  if (!order) return null;

  const displayStatus = getDisplayStatus(order);

  function handleBackdropClick(event: ReactMouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-modal="true"
      aria-labelledby="order-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      <div className={styles.dialogBody}>
        <div className={styles.dialogHeader}>
          <div>
            <h2 id="order-details-title" className={styles.dialogTitle}>
              Pedido #{order.orderNumber}
            </h2>
            <p className={styles.dialogSubtitle}>ID completo: {order.id}</p>
          </div>
          <button
            type="button"
            className={styles.dialogClose}
            aria-label="Fechar detalhes do pedido"
            onClick={onClose}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>

        <dl className={styles.detailGrid}>
          <div>
            <dt>Cliente</dt>
            <dd>{order.customer.name}</dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd>{order.customer.email || '—'}</dd>
          </div>
          <div>
            <dt>Evento</dt>
            <dd>{order.event.title}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{displayStatusLabel(displayStatus)}</dd>
          </div>
          <div>
            <dt>Data da compra</dt>
            <dd>{`${formatOrderDate(order.createdAt)} ${formatOrderTime(order.createdAt)}`.trim()}</dd>
          </div>
          <div>
            <dt>Pagamento</dt>
            <dd>{paymentMethodLabel(order.paymentMethod)}</dd>
          </div>
          <div>
            <dt>Referência</dt>
            <dd>{order.paymentReference ?? '—'}</dd>
          </div>
          <div>
            <dt>Valor total</dt>
            <dd>{formatCurrency(order.totalCents)}</dd>
          </div>
        </dl>

        <div>
          <h3 className={styles.itemsHeading}>Itens do pedido</h3>
          <ul className={styles.itemsList}>
            {order.items.map((item, idx) => (
              <li key={`${item.sectorId}-${item.seatId ?? 'ga'}-${idx}`}>
                <span>
                  {item.sectorName}
                  {item.seatId ? ` · Assento ${item.seatId}` : ''} · {item.quantity}x
                </span>
                <strong>{formatCurrency(item.unitPriceCents * item.quantity)}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.dialogFooter}>
          <Link className={styles.dialogActionLink} href={`${AppRoutes.PANEL}/${order.event.id}`}>
            Abrir dashboard do evento
          </Link>
        </div>
      </div>
    </dialog>
  );
}

export function SalesManagement() {
  const [data, setData] = useState<OrganizerSalesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [eventFilter, setEventFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DisplayOrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [openMenuOrderId, setOpenMenuOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<SaleOrderRecord | null>(null);
  const tableContainerRef = useRef<HTMLDivElement | null>(null);

  const loadSales = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listOrganizerSalesApi();
      setData(response);
    } catch (requestError: unknown) {
      setError(getRequestErrorMessage(requestError, 'Não foi possível carregar os pedidos de vendas.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  useEffect(() => {
    if (!openMenuOrderId) return;
    function handleOutsideClick(event: MouseEvent) {
      if (tableContainerRef.current && !tableContainerRef.current.contains(event.target as Node)) {
        setOpenMenuOrderId(null);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openMenuOrderId]);

  const allItems = data?.items ?? [];
  const paymentMethodOptions = useMemo(() => {
    const methods = new Set(allItems.map((item) => item.paymentMethod || 'unknown'));
    return [...methods];
  }, [allItems]);

  const activeFiltersCount =
    (eventFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (paymentFilter !== 'all' ? 1 : 0);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allItems.filter((order) => {
      if (eventFilter !== 'all' && order.event.id !== eventFilter) return false;
      if (statusFilter !== 'all' && getDisplayStatus(order) !== statusFilter) return false;
      if (paymentFilter !== 'all' && (order.paymentMethod || 'unknown') !== paymentFilter) return false;
      if (!query) return true;

      return (
        order.orderNumber.toLowerCase().includes(query) ||
        order.id.toLowerCase().includes(query) ||
        order.customer.name.toLowerCase().includes(query) ||
        order.customer.email.toLowerCase().includes(query) ||
        order.event.title.toLowerCase().includes(query) ||
        order.ticketLabel.toLowerCase().includes(query)
      );
    });
  }, [allItems, eventFilter, paymentFilter, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredItems, safePage]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setEventFilter('all');
    setStatusFilter('all');
    setPaymentFilter('all');
    setCurrentPage(1);
  };

  const summary = data?.summary;
  const soldProgress = summary
    ? summary.totalCapacity > 0
      ? Math.min(100, (summary.soldTickets / summary.totalCapacity) * 100)
      : summary.soldTickets > 0 ? 100 : 0
    : 0;
  const approvedProgress = summary && summary.totalOrders > 0
    ? Math.min(100, (summary.approvedOrders / summary.totalOrders) * 100)
    : 0;
  const availableProgress = summary && summary.availableTickets !== null && summary.totalCapacity > 0
    ? Math.min(100, (summary.availableTickets / summary.totalCapacity) * 100)
    : 0;
  const pendingProgress = summary && summary.totalOrders > 0
    ? Math.min(100, (summary.pendingReservations / summary.totalOrders) * 100)
    : 0;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Gestão de Vendas</h1>
          <p className={styles.lead}>
            Controle detalhado de compras, status de pagamentos e dados de clientes.
          </p>
        </div>
      </header>

      {data && data.unavailableEventsCount > 0 ? (
        <Alert variant="error">
          Não foi possível carregar os pedidos de {data.unavailableEventsCount} evento(s). Os dados exibidos podem estar parciais.
        </Alert>
      ) : null}

      {error ? <Alert variant="error">{error}</Alert> : null}
      {error ? (
        <button type="button" className={styles.retryButton} onClick={() => void loadSales()}>
          Tentar novamente
        </button>
      ) : null}

      {loading ? <p className={styles.statusText}>Carregando vendas e pedidos...</p> : null}

      {!loading && !error && summary ? (
        <>
          <section className={styles.kpiGrid} aria-label="Resumo de vendas">
            <article className={styles.kpiItem}>
              <div className={styles.kpiHeader}>
                <div>
                  <p className={styles.kpiLabel}>INGRESSOS VENDIDOS</p>
                  <p className={styles.kpiValue}>{numberFormatter.format(summary.soldTickets)}</p>
                </div>
                <i className={`bi bi-cash-stack ${styles.kpiIcon}`} aria-hidden="true" />
              </div>
              <div className={styles.kpiProgressTrack} aria-hidden="true">
                <span className={styles.kpiProgressFill} style={{ width: `${soldProgress}%` }} />
              </div>
              <div className={styles.kpiFooter}>
                {renderTrend(summary.trends.soldTicketsPct, 'Compras aprovadas')}
                <span className={styles.kpiTarget}>
                  {summary.totalCapacity > 0
                    ? `Capacidade: ${numberFormatter.format(summary.totalCapacity)}`
                    : `${numberFormatter.format(summary.approvedOrders)} pedido(s)`}
                </span>
              </div>
            </article>

            <article className={styles.kpiItem}>
              <div className={styles.kpiHeader}>
                <div>
                  <p className={styles.kpiLabel}>PEDIDOS APROVADOS</p>
                  <p className={styles.kpiValue}>{numberFormatter.format(summary.approvedOrders)}</p>
                </div>
                <i className={`bi bi-clipboard-check-fill ${styles.kpiIcon}`} aria-hidden="true" />
              </div>
              <div className={styles.kpiProgressTrack} aria-hidden="true">
                <span className={styles.kpiProgressFill} style={{ width: `${approvedProgress}%` }} />
              </div>
              <div className={styles.kpiFooter}>
                {renderTrend(summary.trends.approvedOrdersPct, 'Pagamentos confirmados')}
                <span className={styles.kpiTarget}>Total: {numberFormatter.format(summary.totalOrders)}</span>
              </div>
            </article>

            <article className={styles.kpiItem}>
              <div className={styles.kpiHeader}>
                <div>
                  <p className={styles.kpiLabel}>DISPONÍVEIS</p>
                  <p className={styles.kpiValue}>
                    {summary.availableTickets === null ? '—' : numberFormatter.format(summary.availableTickets)}
                  </p>
                </div>
                <i className={`bi bi-people-fill ${styles.kpiIcon}`} aria-hidden="true" />
              </div>
              <div className={styles.kpiProgressTrack} aria-hidden="true">
                <span className={styles.kpiProgressFill} style={{ width: `${availableProgress}%` }} />
              </div>
              <div className={styles.kpiFooter}>
                <span className={styles.trendMuted}>
                  Em {numberFormatter.format(summary.activeEvents)} evento{summary.activeEvents === 1 ? '' : 's'} ativo{summary.activeEvents === 1 ? '' : 's'}
                </span>
                <span className={styles.kpiTarget}>
                  Capacidade: {numberFormatter.format(summary.totalCapacity)}
                </span>
              </div>
            </article>

            <article className={styles.kpiItem}>
              <div className={styles.kpiHeader}>
                <div>
                  <p className={styles.kpiLabel}>RESERVAS PENDENTES</p>
                  <p className={styles.kpiValue}>{numberFormatter.format(summary.pendingReservations)}</p>
                </div>
                <i className={`bi bi-clock ${styles.kpiIcon}`} aria-hidden="true" />
              </div>
              <div className={styles.kpiProgressTrack} aria-hidden="true">
                <span className={styles.kpiProgressFill} style={{ width: `${pendingProgress}%` }} />
              </div>
              <div className={styles.kpiFooter}>
                {renderTrend(summary.trends.pendingReservationsPct, 'Aguardando pagamento')}
                <span className={styles.kpiTarget}>Total: {numberFormatter.format(summary.totalOrders)}</span>
              </div>
            </article>
          </section>

          <section className={styles.toolbar} aria-label="Busca e exportação de vendas">
            <div className={styles.searchBox}>
              <i className={`bi bi-search ${styles.searchIcon}`} aria-hidden="true" />
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Buscar por pedido, cliente ou ingresso..."
                aria-label="Buscar por pedido, cliente ou ingresso"
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
              />
            </div>

            <div className={styles.toolbarActions}>
              <button
                type="button"
                className={`${styles.toolbarButton} ${showFilters || activeFiltersCount > 0 ? styles.toolbarButtonActive : ''}`.trim()}
                aria-expanded={showFilters}
                onClick={() => setShowFilters((prev) => !prev)}
              >
                <i className="bi bi-sliders" aria-hidden="true" />
                <span>Filtros</span>
                {activeFiltersCount > 0 ? (
                  <span className={styles.filterBadge}>{activeFiltersCount}</span>
                ) : null}
              </button>

              <button
                type="button"
                className={styles.toolbarButton}
                disabled={filteredItems.length === 0}
                onClick={() => downloadSalesCsv(filteredItems)}
              >
                <i className="bi bi-download" aria-hidden="true" />
                <span>Exportar CSV</span>
              </button>

              <button
                type="button"
                className={`${styles.toolbarButton} ${styles.primaryAction}`}
                onClick={() => window.print()}
              >
                <i className="bi bi-file-earmark-pdf" aria-hidden="true" />
                <span>Exportar PDF</span>
              </button>
            </div>
          </section>

          {showFilters ? (
            <section className={styles.filterPanel} aria-label="Filtros avançados">
              <label className={styles.filterField}>
                <span>Evento</span>
                <select
                  value={eventFilter}
                  onChange={(event) => {
                    setEventFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">Todos os eventos</option>
                  {data.events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.filterField}>
                <span>Status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as 'all' | DisplayOrderStatus);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">Todos os status</option>
                  <option value="completed">Concluído</option>
                  <option value="processing">Em Processamento</option>
                  <option value="pending">Pendente</option>
                  <option value="cancelled">Cancelado</option>
                  <option value="refunded">Reembolsado</option>
                </select>
              </label>

              <label className={styles.filterField}>
                <span>Pagamento</span>
                <select
                  value={paymentFilter}
                  onChange={(event) => {
                    setPaymentFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">Todos os pagamentos</option>
                  {paymentMethodOptions.map((method) => (
                    <option key={method} value={method}>
                      {paymentMethodLabel(method)}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className={styles.clearFiltersButton}
                onClick={handleClearFilters}
              >
                Limpar filtros
              </button>
            </section>
          ) : null}

          {allItems.length === 0 ? (
            <section className={styles.emptyCard}>
              <h2>Nenhuma venda registrada</h2>
              <p>Quando seus clientes comprarem ingressos, os pedidos aparecerão aqui.</p>
            </section>
          ) : filteredItems.length === 0 ? (
            <section className={styles.emptyCard}>
              <h2>Nenhum pedido encontrado</h2>
              <p>Nenhum pedido corresponde aos termos de busca ou filtros aplicados.</p>
            </section>
          ) : (
            <section className={styles.tableSection} ref={tableContainerRef}>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Nº DO PEDIDO</th>
                      <th scope="col">CLIENTE</th>
                      <th scope="col">EVENTO</th>
                      <th scope="col">INGRESSO</th>
                      <th scope="col">DATA/HORA</th>
                      <th scope="col">PAGAMENTO</th>
                      <th scope="col" className={styles.amountCol}>VALOR TOTAL</th>
                      <th scope="col" className={styles.statusCol}>STATUS</th>
                      <th scope="col" className={styles.actionsCol}>
                        <span className="sr-only">Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((order) => {
                      const displayStatus = getDisplayStatus(order);
                      const isMenuOpen = openMenuOrderId === order.id;
                      return (
                        <tr key={order.id}>
                          <td className={styles.orderNumCol}>{order.orderNumber}</td>
                          <td>
                            <div className={styles.customerCell}>
                              <span className={styles.customerName}>{order.customer.name}</span>
                              {order.customer.email ? (
                                <span className={styles.customerEmail}>{order.customer.email}</span>
                              ) : null}
                            </div>
                          </td>
                          <td className={styles.eventCol}>{order.event.title}</td>
                          <td className={styles.ticketCol}>{order.ticketLabel}</td>
                          <td>
                            <div className={styles.dateCell}>
                              <span>{formatOrderDate(order.createdAt)}</span>
                              <span className={styles.timeText}>{formatOrderTime(order.createdAt)}</span>
                            </div>
                          </td>
                          <td className={styles.paymentCol}>{paymentMethodLabel(order.paymentMethod)}</td>
                          <td className={styles.amountCol}>{formatCurrency(order.totalCents)}</td>
                          <td className={styles.statusCol}>
                            <span className={displayStatusClass(displayStatus)}>
                              {displayStatusLabel(displayStatus)}
                            </span>
                          </td>
                          <td className={styles.actionsCol}>
                            <button
                              type="button"
                              className={styles.menuTrigger}
                              aria-label={`Ações do pedido ${order.orderNumber}`}
                              aria-expanded={isMenuOpen}
                              onClick={() => setOpenMenuOrderId(isMenuOpen ? null : order.id)}
                            >
                              <i className="bi bi-three-dots-vertical" aria-hidden="true" />
                            </button>
                            {isMenuOpen ? (
                              <div className={styles.rowMenu} role="menu">
                                <button
                                  type="button"
                                  role="menuitem"
                                  className={styles.rowMenuItem}
                                  onClick={() => {
                                    setOpenMenuOrderId(null);
                                    setSelectedOrder(order);
                                  }}
                                >
                                  <i className="bi bi-eye" aria-hidden="true" />
                                  <span>Ver detalhes</span>
                                </button>
                                <Link
                                  role="menuitem"
                                  className={styles.rowMenuItem}
                                  href={`${AppRoutes.PANEL}/${order.event.id}`}
                                  onClick={() => setOpenMenuOrderId(null)}
                                >
                                  <i className="bi bi-bar-chart" aria-hidden="true" />
                                  <span>Dashboard do evento</span>
                                </Link>
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className={styles.paginationBar}>
                <p className={styles.paginationInfo}>
                  {totalPages === 1
                    ? `Mostrando ${filteredItems.length} de ${filteredItems.length} pedido${filteredItems.length === 1 ? '' : 's'}`
                    : `Mostrando ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredItems.length)} de ${filteredItems.length} pedidos`}
                </p>

                <div className={styles.paginationControls} aria-label="Paginação de pedidos">
                  <button
                    type="button"
                    className={styles.pageButton}
                    aria-label="Página anterior"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  >
                    <i className="bi bi-chevron-left" aria-hidden="true" />
                  </button>

                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      className={`${styles.pageButton} ${page === safePage ? styles.pageButtonActive : ''}`.trim()}
                      aria-current={page === safePage ? 'page' : undefined}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    className={styles.pageButton}
                    aria-label="Próxima página"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  >
                    <i className="bi bi-chevron-right" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>
          )}
        </>
      ) : null}

      <OrderDetailsDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}
