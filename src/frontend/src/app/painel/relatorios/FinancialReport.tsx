'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { listOrganizerEventReportsApi, type OrganizerEventReport } from '@/api/dashboard/list-organizer-event-reports.api';
import { Alert } from '@/components/Alert';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type {
  DailyPaymentMethodPoint,
  DailySectorSalesPoint,
} from '@/utils/types/dashboard.type';
import type { EventSummarySector } from '@/utils/types/event.type';
import styles from './FinancialReport.module.css';

interface EventFinancialRow {
  report: OrganizerEventReport & { dashboard: NonNullable<OrganizerEventReport['dashboard']> };
  sold: number;
  issued: number;
  checkedIn: number;
  revenueCents: number;
  processingFeesCents: number;
  saleOrders: number;
  feeOrders: number;
  refundedCents: number;
  refundedOrders: number;
  pendingOrders: number;
  dailyPaymentMethods: DailyPaymentMethodPoint[];
  dailySectorSales: DailySectorSalesPoint[];
}

interface SectorFinancialRow {
  key: string;
  eventTitle: string;
  name: string;
  sold: number;
  revenueCents: number;
  capacity?: number;
}

interface PaymentMethodSummary {
  method: string;
  orders: number;
  revenueCents: number;
}

const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

const percentDecimalFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});

function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return shortDateFormatter.format(date);
}

function formatDeductionCents(cents: number): string {
  if (cents <= 0) return formatCurrency(0);
  return `- ${formatCurrency(cents)}`;
}

function isInPeriod(date: string, startDate: string, endDate: string): boolean {
  return (!startDate || date >= startDate) && (!endDate || date <= endDate);
}

function summarizeReport(
  report: OrganizerEventReport,
  startDate: string,
  endDate: string,
): EventFinancialRow | null {
  if (!report.dashboard?.financial) return null;
  const { financial, attendance } = report.dashboard;
  const dailySales = financial.dailySales.filter(({ date }) => isInPeriod(date, startDate, endDate));
  const dailyPaymentMethods = financial.dailyPaymentMethods.filter(({ date }) => isInPeriod(date, startDate, endDate));
  const dailySectorSales = financial.dailySectorSales.filter(({ date }) => isInPeriod(date, startDate, endDate));
  const dailyRefunds = financial.dailyRefunds.filter(({ date }) => isInPeriod(date, startDate, endDate));
  const dailyPending = financial.dailyPendingReservations.filter(({ date }) => isInPeriod(date, startDate, endDate));

  return {
    report: report as EventFinancialRow['report'],
    sold: dailySales.reduce((sum, item) => sum + item.sold, 0),
    issued: attendance.issued,
    checkedIn: attendance.checkedIn,
    revenueCents: dailySales.reduce((sum, item) => sum + item.revenueCents, 0),
    processingFeesCents: dailySales.reduce((sum, item) => sum + item.processingFeesCents, 0),
    saleOrders: dailySales.reduce((sum, item) => sum + item.saleOrders, 0),
    feeOrders: dailySales.reduce((sum, item) => sum + item.feeOrders, 0),
    refundedCents: dailyRefunds.reduce((sum, item) => sum + item.refundedCents, 0),
    refundedOrders: dailyRefunds.reduce((sum, item) => sum + item.refundedOrders, 0),
    pendingOrders: dailyPending.reduce((sum, item) => sum + item.pendingOrders, 0),
    dailyPaymentMethods,
    dailySectorSales,
  };
}

function csvCell(value: string | number): string {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function getRowNetRevenueCents(row: EventFinancialRow): number | null {
  return row.feeOrders === row.saleOrders
    ? row.revenueCents - row.processingFeesCents - row.refundedCents
    : null;
}

function downloadCsv(rows: EventFinancialRow[]) {
  const header = ['Data', 'Evento', 'Lotes Emitidos', 'Validadas na Porta', 'No-Show', 'Receita Líquida'];
  const content = [
    header,
    ...rows.map((row) => {
      const netCents = getRowNetRevenueCents(row);
      return [
        formatShortDate(row.report.event.startsAt),
        row.report.event.title,
        row.issued,
        row.checkedIn,
        Math.max(0, row.issued - row.checkedIn),
        netCents === null ? '—' : (netCents / 100).toFixed(2).replace('.', ','),
      ];
    }),
  ].map((line) => line.map(csvCell).join(';')).join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `relatorio-financeiro-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function getSectorRows(rows: EventFinancialRow[]): SectorFinancialRow[] {
  return rows.flatMap(({ report, dailySectorSales }) => {
    const sectors = report.event.sectors ?? [];
    const seen = new Set<string>();
    const result: SectorFinancialRow[] = sectors.map((sector: EventSummarySector) => {
      seen.add(sector.id);
      const sales = dailySectorSales.filter((item) => item.sectorId === sector.id);
      return {
        key: `${report.event.id}-${sector.id}`,
        eventTitle: report.event.title,
        name: sector.name,
        sold: sales.reduce((sum, item) => sum + item.sold, 0),
        revenueCents: sales.reduce((sum, item) => sum + item.revenueCents, 0),
        capacity: sector.capacity,
      };
    });

    for (const sales of dailySectorSales) {
      if (seen.has(sales.sectorId)) continue;
      seen.add(sales.sectorId);
      const matchingSales = dailySectorSales.filter((item) => item.sectorId === sales.sectorId);
      result.push({
        key: `${report.event.id}-${sales.sectorId}`,
        eventTitle: report.event.title,
        name: `Setor (${sales.sectorId})`,
        sold: matchingSales.reduce((sum, item) => sum + item.sold, 0),
        revenueCents: matchingSales.reduce((sum, item) => sum + item.revenueCents, 0),
      });
    }
    return result;
  }).sort((left, right) => right.sold - left.sold);
}

function summarizePaymentMethods(rows: EventFinancialRow[]): PaymentMethodSummary[] {
  const summary = new Map<string, PaymentMethodSummary>();
  for (const row of rows) {
    for (const payment of row.dailyPaymentMethods) {
      const current = summary.get(payment.method) ?? {
        method: payment.method,
        orders: 0,
        revenueCents: 0,
      };
      summary.set(payment.method, {
        method: payment.method,
        orders: current.orders + payment.orders,
        revenueCents: current.revenueCents + payment.revenueCents,
      });
    }
  }
  return [...summary.values()].sort((left, right) => right.revenueCents - left.revenueCents);
}

function paymentMethodLabel(method: string): string {
  if (method === 'unknown') return 'Não informado';
  if (method === 'card' || method === 'card_unknown') return 'Cartão';
  if (method === 'card_credit') return 'Cartão de Crédito';
  if (method === 'card_debit') return 'Cartão de Débito';
  if (method === 'card_prepaid') return 'Cartão Pré-pago';
  if (method === 'pix') return 'PIX';
  if (method === 'boleto') return 'Boleto';
  return method.replaceAll('_', ' ');
}

export function FinancialReport() {
  const [reports, setReports] = useState<OrganizerEventReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [eventId, setEventId] = useState('all');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listOrganizerEventReportsApi();
      setReports(result.items);
    } catch (requestError: unknown) {
      setError(getRequestErrorMessage(requestError, 'Não foi possível carregar o relatório financeiro.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const hasInvalidDateRange = Boolean(startDate && endDate && startDate > endDate);
  const filteredReports = useMemo(
    () => reports.filter(({ event }) => eventId === 'all' || event.id === eventId),
    [eventId, reports],
  );
  const rows = useMemo(
    () => hasInvalidDateRange
      ? []
      : filteredReports
        .map((report) => summarizeReport(report, startDate, endDate))
        .filter((row): row is EventFinancialRow => row !== null),
    [endDate, filteredReports, hasInvalidDateRange, startDate],
  );
  const failedInFilter = hasInvalidDateRange ? 0 : filteredReports.length - rows.length;
  const totalRevenueCents = rows.reduce((sum, row) => sum + row.revenueCents, 0);
  const totalIssued = rows.reduce((sum, row) => sum + row.issued, 0);
  const totalCheckedIn = rows.reduce((sum, row) => sum + row.checkedIn, 0);
  const totalFeesCents = rows.reduce((sum, row) => sum + row.processingFeesCents, 0);
  const totalSaleOrders = rows.reduce((sum, row) => sum + row.saleOrders, 0);
  const totalFeeOrders = rows.reduce((sum, row) => sum + row.feeOrders, 0);
  const totalRefundedCents = rows.reduce((sum, row) => sum + row.refundedCents, 0);
  const feeCoverageComplete = totalFeeOrders === totalSaleOrders;
  const missingFeeOrders = Math.max(0, totalSaleOrders - totalFeeOrders);
  const netRevenueCents = feeCoverageComplete
    ? totalRevenueCents - totalFeesCents - totalRefundedCents
    : null;
  const totalNoShow = Math.max(0, totalIssued - totalCheckedIn);
  const totalNoShowPct = totalIssued > 0 ? (totalNoShow / totalIssued) * 100 : 0;

  const sectorRows = useMemo(() => getSectorRows(rows), [rows]);
  const duplicateSectorNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sector of sectorRows) {
      counts.set(sector.name, (counts.get(sector.name) ?? 0) + 1);
    }
    return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([name]) => name));
  }, [sectorRows]);
  const paymentMethods = useMemo(() => summarizePaymentMethods(rows), [rows]);
  const maxSectorSales = Math.max(1, ...sectorRows.map((sector) => sector.sold));

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Relatórios Financeiros e Operacionais</h1>
          <p className={styles.lead}>
            Configure os filtros abaixo para conciliação financeira, análise de inventário e extração de dados.
          </p>
        </div>
      </header>

      <section className={styles.filters} aria-label="Filtros do relatório">
        <div className={styles.filtersGroup}>
          <div className={styles.filterField}>
            <span className={styles.filterLabel}>Período</span>
            <div className={styles.dateRangeRow}>
              <input
                type="date"
                aria-label="Data inicial"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
              <input
                type="date"
                aria-label="Data final"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          </div>

          <label className={`${styles.filterField} ${styles.eventFilter}`}>
            <span className={styles.filterLabel}>Evento</span>
            <select value={eventId} onChange={(event) => setEventId(event.target.value)}>
              <option value="all">Todos os Eventos</option>
              {reports.map(({ event }) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={styles.exportActions}>
          <button
            type="button"
            className={styles.exportButton}
            disabled={rows.length === 0}
            onClick={() => downloadCsv(rows)}
          >
            <i className="bi bi-download" aria-hidden="true" /> Exportar CSV
          </button>
          <button
            type="button"
            className={`${styles.exportButton} ${styles.primaryExport}`}
            onClick={() => window.print()}
          >
            <i className="bi bi-file-earmark-pdf" aria-hidden="true" /> Exportar PDF
          </button>
        </div>
      </section>

      {failedInFilter > 0 ? (
        <Alert variant="error">
          Indicadores indisponíveis para {failedInFilter} evento(s) deste filtro. Os totais usam somente dados carregados.
        </Alert>
      ) : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
      {loading ? <p className={styles.statusText}>Carregando dados financeiros...</p> : null}

      {!loading && !error ? (
        <>
          {hasInvalidDateRange ? (
            <Alert variant="error">A data inicial deve ser anterior ou igual à data final.</Alert>
          ) : null}

          <section className={styles.kpiGrid} aria-label="Resumo financeiro">
            <article className={styles.kpiItem}>
              <p className={styles.kpiLabel}>Receita Bruta</p>
              <p className={styles.kpiValue}>{formatCurrency(totalRevenueCents)}</p>
            </article>

            <article className={styles.kpiItem}>
              <p className={styles.kpiLabel}>Taxas e Estornos</p>
              <p className={styles.kpiValue}>
                {feeCoverageComplete ? formatDeductionCents(totalFeesCents + totalRefundedCents) : '—'}
              </p>
              {!feeCoverageComplete ? (
                <p className={styles.kpiHelper}>
                  Tarifa Stripe ausente em {missingFeeOrders} pedido(s)
                </p>
              ) : null}
            </article>

            <article className={styles.kpiItem}>
              <p className={styles.kpiLabel}>Receita Líquida</p>
              <p className={styles.kpiValue}>
                {netRevenueCents === null ? '—' : formatCurrency(netRevenueCents)}
              </p>
            </article>

            <article className={styles.kpiItem}>
              <p className={styles.kpiLabel}>
                Bilhetes Validados <span className={styles.kpiLabelSub}>(Check-in)</span>
              </p>
              <p className={styles.kpiValue}>
                {totalCheckedIn.toLocaleString('pt-BR')}{' '}
                <span className={styles.kpiValueSub}>/ {totalIssued.toLocaleString('pt-BR')} emitidos</span>
              </p>
            </article>
          </section>

          <div className={styles.analyticsGrid}>
            <section className={styles.analyticsSection}>
              <h2 className={styles.sectionTitle}>Distribuição de Métodos de Pagamento</h2>
              {paymentMethods.length === 0 ? (
                <p className={styles.emptyText}>Não há pedidos pagos no período selecionado.</p>
              ) : (
                <ul className={styles.methodList}>
                  {paymentMethods.map((method) => {
                    const percentage = totalRevenueCents > 0
                      ? (method.revenueCents / totalRevenueCents) * 100
                      : 0;
                    return (
                      <li className={styles.methodRow} key={method.method}>
                        <span className={styles.methodName}>{paymentMethodLabel(method.method)}</span>
                        <div className={styles.methodBarArea}>
                          <span
                            className={styles.methodBarFill}
                            style={{ width: `${Math.min(100, percentage)}%` }}
                            title={`${formatCurrency(method.revenueCents)} · ${method.orders} pedido(s)`}
                          />
                        </div>
                        <strong className={styles.methodPercent}>{Math.round(percentage)}%</strong>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className={styles.analyticsSection}>
              <h2 className={styles.sectionTitle}>Desempenho por Categoria (Setores)</h2>
              {sectorRows.length === 0 ? (
                <p className={styles.emptyText}>Nenhum dado de setor para este período.</p>
              ) : (
                <ul className={styles.sectorList}>
                  {sectorRows.map((sector) => {
                    const percentage = sector.capacity && sector.capacity > 0
                      ? Math.min(100, (sector.sold / sector.capacity) * 100)
                      : (sector.sold / maxSectorSales) * 100;
                    const displayName = duplicateSectorNames.has(sector.name)
                      ? `${sector.name} (${sector.eventTitle})`
                      : sector.name;
                    return (
                      <li className={styles.sectorItem} key={sector.key}>
                        <div className={styles.sectorTopline}>
                          <span>{displayName}</span>
                          <strong>{Math.round(percentage)}%</strong>
                        </div>
                        <div className={styles.barTrack}>
                          <span className={styles.barFill} style={{ width: `${Math.min(100, percentage)}%` }} />
                        </div>
                        <div className={styles.sectorMeta}>
                          <span>
                            {sector.capacity
                              ? `${sector.sold.toLocaleString('pt-BR')} / ${sector.capacity.toLocaleString('pt-BR')} lugares`
                              : `${sector.sold.toLocaleString('pt-BR')} ingressos`}
                          </span>
                          <span>{formatCurrency(sector.revenueCents)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <section className={styles.tableSection}>
            <div className={styles.tableHeading}>
              <h2>Pré-visualização para Exportação</h2>
              <span>Exibindo resumo consolidado</span>
            </div>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">DATA</th>
                    <th scope="col">EVENTO</th>
                    <th scope="col" className={styles.numericCol}>LOTES EMITIDOS</th>
                    <th scope="col" className={styles.numericCol}>VALIDADAS NA PORTA</th>
                    <th scope="col" className={styles.numericCol}>NO-SHOW</th>
                    <th scope="col" className={styles.numericCol}>RECEITA LÍQUIDA</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.map((report) => {
                    const row = hasInvalidDateRange ? null : summarizeReport(report, startDate, endDate);
                    const noShow = row ? Math.max(0, row.issued - row.checkedIn) : null;
                    const noShowPct = row && row.issued > 0 && noShow !== null
                      ? Math.round((noShow / row.issued) * 100)
                      : 0;
                    const rowNetCents = row ? getRowNetRevenueCents(row) : null;
                    return (
                      <tr key={report.event.id}>
                        <td className={styles.dateCol}>{formatShortDate(report.event.startsAt)}</td>
                        <td className={styles.eventCol}>{report.event.title}</td>
                        <td className={styles.numericCol}>{row ? row.issued.toLocaleString('pt-BR') : '—'}</td>
                        <td className={styles.numericCol}>{row ? row.checkedIn.toLocaleString('pt-BR') : '—'}</td>
                        <td className={styles.numericCol}>
                          {noShow === null ? (
                            '—'
                          ) : (
                            <>
                              {noShow.toLocaleString('pt-BR')}{' '}
                              <span className={styles.mutedInline}>({noShowPct}%)</span>
                            </>
                          )}
                        </td>
                        <td className={`${styles.numericCol} ${styles.netRevenueCol}`}>
                          {rowNetCents === null ? '—' : formatCurrency(rowNetCents)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {rows.length > 0 ? (
                  <tfoot>
                    <tr>
                      <th scope="row" colSpan={2}>TOTAL CONSOLIDADO (PERÍODO)</th>
                      <td className={styles.numericCol}>{totalIssued.toLocaleString('pt-BR')}</td>
                      <td className={styles.numericCol}>{totalCheckedIn.toLocaleString('pt-BR')}</td>
                      <td className={styles.numericCol}>
                        {totalNoShow.toLocaleString('pt-BR')}{' '}
                        <span className={styles.mutedInline}>
                          ({percentDecimalFormatter.format(totalNoShowPct)}%)
                        </span>
                      </td>
                      <td className={`${styles.numericCol} ${styles.netRevenueCol}`}>
                        {netRevenueCents === null ? '—' : formatCurrency(netRevenueCents)}
                      </td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
              {!loading && filteredReports.length === 0 ? (
                <p className={styles.emptyText}>Nenhum evento corresponde ao filtro selecionado.</p>
              ) : null}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
