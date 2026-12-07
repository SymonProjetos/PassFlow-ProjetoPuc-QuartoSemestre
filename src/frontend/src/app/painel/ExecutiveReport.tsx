'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { listOrganizerEventReportsApi, type OrganizerEventReport } from '@/api/dashboard/list-organizer-event-reports.api';
import { api } from '@/lib/axios';
import { Alert } from '@/components/Alert';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { DailySalesPoint } from '@/utils/types/dashboard.type';
import { EventStatus, type EventSummary } from '@/utils/types/event.type';
import { DailySalesChart } from './DailySalesChart';
import styles from './ExecutiveReport.module.css';

interface EventMetric {
  report: OrganizerEventReport & { dashboard: NonNullable<OrganizerEventReport['dashboard']> };
  sold: number;
  revenueCents: number;
  pendingOrders: number;
  available: number | null;
}

function summarize(report: OrganizerEventReport): EventMetric | null {
  if (!report.dashboard) return null;
  const capacities = (report.event.sectors ?? []).map(({ capacity }) => capacity);
  const available = capacities.length > 0 && capacities.every((capacity) => capacity !== undefined)
    ? Math.max(0, capacities.reduce((sum, capacity) => sum + (capacity ?? 0), 0) - report.dashboard.attendance.issued)
    : null;

  return {
    report: report as EventMetric['report'],
    sold: report.dashboard.financial.dailySales.reduce((sum, item) => sum + item.sold, 0),
    revenueCents: report.dashboard.financial.dailySales.reduce((sum, item) => sum + item.revenueCents, 0),
    pendingOrders: report.dashboard.financial.dailyPendingReservations.reduce(
      (sum, item) => sum + item.pendingOrders,
      0,
    ),
    available,
  };
}

const numberFormatter = new Intl.NumberFormat('pt-BR');
const trendPercentFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});
const eventDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

function formatEventDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const formatted = eventDateFormatter
    .format(date)
    .replace(' de ', ' ')
    .replace(' de ', ', ')
    .replaceAll('.', '');
  return formatted.replace(/(^\d+\s+)([a-zà-ÿ])/i, (_, prefix: string, firstLetter: string) => (
    `${prefix}${firstLetter.toLocaleUpperCase('pt-BR')}`
  ));
}

function eventStatusLabel(status?: EventSummary['status']): string {
  if (!status) return '—';
  if (status === EventStatus.PUBLISHED) return 'Ativo';
  if (status === EventStatus.DRAFT) return 'Pendente';
  if (status === EventStatus.FINISHED) return 'Encerrado';
  return 'Cancelado';
}

function eventStatusClass(status?: EventSummary['status']): string {
  if (status === EventStatus.PUBLISHED) return styles.statusActive;
  if (status === EventStatus.DRAFT) return styles.statusPending;
  if (status === EventStatus.FINISHED) return styles.statusFinished;
  if (status === EventStatus.CANCELLED) return styles.statusCancelled;
  return styles.statusUnknown;
}

function computeMonthlyTrend(
  dailySales: DailySalesPoint[],
  selector: (point: DailySalesPoint) => number,
): { positive: boolean; label: string } | null {
  if (dailySales.length === 0) return null;
  const latestDate = new Date(`${dailySales[dailySales.length - 1].date}T00:00:00.000Z`);
  if (Number.isNaN(latestDate.getTime())) return null;

  const currentStart = new Date(latestDate.getTime());
  currentStart.setUTCDate(currentStart.getUTCDate() - 29);
  const previousStart = new Date(currentStart.getTime());
  previousStart.setUTCDate(previousStart.getUTCDate() - 30);

  const currentStartIso = currentStart.toISOString().slice(0, 10);
  const previousStartIso = previousStart.toISOString().slice(0, 10);

  let currentTotal = 0;
  let previousTotal = 0;
  for (const point of dailySales) {
    if (point.date >= currentStartIso) {
      currentTotal += selector(point);
    } else if (point.date >= previousStartIso) {
      previousTotal += selector(point);
    }
  }

  if (previousTotal <= 0) return null;
  const deltaPct = ((currentTotal - previousTotal) / previousTotal) * 100;
  const positive = deltaPct >= 0;
  const arrow = positive ? '↑' : '↓';
  return {
    positive,
    label: `${arrow} ${trendPercentFormatter.format(Math.abs(deltaPct))}% vs mês anterior`,
  };
}

export function ExecutiveReport() {
  const [reports, setReports] = useState<OrganizerEventReport[]>([]);
  const [unavailableCount, setUnavailableCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [salesPeriod, setSalesPeriod] = useState<7 | 30>(7);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await listOrganizerEventReportsApi();
      setReports(result.items);
      setUnavailableCount(result.unavailableCount);
    } catch (requestError: unknown) {
      setError(getRequestErrorMessage(requestError, 'Não foi possível carregar o relatório executivo.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const metrics = useMemo(
    () => reports.map(summarize).filter((item): item is EventMetric => item !== null),
    [reports],
  );
  const totalSold = metrics.reduce((sum, item) => sum + item.sold, 0);
  const totalRevenueCents = metrics.reduce((sum, item) => sum + item.revenueCents, 0);
  const pendingOrders = metrics.reduce((sum, item) => sum + item.pendingOrders, 0);
  const activeReports = reports.filter(({ event }) => event.status === EventStatus.PUBLISHED);
  const activeMetrics = metrics.filter(({ report }) => report.event.status === EventStatus.PUBLISHED);
  const activeEvents = activeReports.length;
  const availableTickets = activeEvents === 0
    ? 0
    : activeMetrics.length === activeEvents && activeMetrics.every((item) => item.available !== null)
      ? activeMetrics.reduce((sum, item) => sum + (item.available ?? 0), 0)
      : null;

  const dailySales = useMemo(() => {
    const chartItems = metrics.reduce((byDate, item) => {
      for (const point of item.report.dashboard.financial.dailySales) {
        const current: DailySalesPoint = byDate.get(point.date) ?? {
          date: point.date,
          sold: 0,
          revenueCents: 0,
          saleOrders: 0,
          processingFeesCents: 0,
          feeOrders: 0,
        };
        byDate.set(point.date, {
          date: point.date,
          sold: current.sold + point.sold,
          revenueCents: current.revenueCents + point.revenueCents,
          saleOrders: current.saleOrders + point.saleOrders,
          processingFeesCents: current.processingFeesCents + point.processingFeesCents,
          feeOrders: current.feeOrders + point.feeOrders,
        });
      }
      return byDate;
    }, new Map<string, DailySalesPoint>());
    return [...chartItems.values()].sort((left, right) => left.date.localeCompare(right.date));
  }, [metrics]);

  const soldTrend = useMemo(() => computeMonthlyTrend(dailySales, (point) => point.sold), [dailySales]);
  const revenueTrend = useMemo(
    () => computeMonthlyTrend(dailySales, (point) => point.revenueCents),
    [dailySales],
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Dashboard Executivo</h1>
          <p className={styles.lead}>
            Acompanhe a saúde do seu negócio e o desempenho consolidado em tempo real.
          </p>
        </div>
      </header>

      {unavailableCount > 0 ? (
        <Alert variant="error">
          Não foi possível carregar os indicadores de {unavailableCount} evento(s). Os totais incluem apenas dados disponíveis.
        </Alert>
      ) : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
      {error ? (
        <button className={styles.retryButton} type="button" onClick={() => void loadReports()}>
          Tentar novamente
        </button>
      ) : null}
      {loading ? <p className={styles.statusText}>Carregando indicadores...</p> : null}

      {!loading && !error && reports.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2>Nenhum evento encontrado</h2>
          <p>Cadastre um evento para acompanhar os indicadores executivos.</p>
          <Link href={AppRoutes.PANEL_EVENTS}>Ver eventos</Link>
        </section>
      ) : null}

      {!loading && !error && reports.length > 0 ? (
        <>
          <section className={styles.kpiGrid} aria-label="Indicadores executivos">
            <article className={styles.kpiCard}>
              <span className={`${styles.kpiIcon} ${styles.kpiIconTicket}`} aria-hidden="true">
                <i className="bi bi-ticket-perforated-fill" />
              </span>
              <div className={styles.kpiContent}>
                <p className={styles.kpiLabel}>Ingressos vendidos</p>
                <p className={styles.kpiValue}>{numberFormatter.format(totalSold)}</p>
                <p className={`${styles.kpiHelper} ${soldTrend && !soldTrend.positive ? styles.helperNegative : styles.helperPositive}`}>
                  {soldTrend ? soldTrend.label : 'Compras aprovadas nos eventos'}
                </p>
              </div>
            </article>

            <article className={styles.kpiCard}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <i className="bi bi-coin" />
              </span>
              <div className={styles.kpiContent}>
                <p className={styles.kpiLabel}>Receita</p>
                <p className={styles.kpiValue}>{formatCurrency(totalRevenueCents)}</p>
                <p className={`${styles.kpiHelper} ${revenueTrend && !revenueTrend.positive ? styles.helperNegative : styles.helperPositive}`}>
                  {revenueTrend ? revenueTrend.label : 'Receita bruta acumulada'}
                </p>
              </div>
            </article>

            <article className={styles.kpiCard}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <i className="bi bi-people-fill" />
              </span>
              <div className={styles.kpiContent}>
                <p className={styles.kpiLabel}>Disponíveis</p>
                <p className={styles.kpiValue}>{availableTickets === null ? '—' : numberFormatter.format(availableTickets)}</p>
                <p className={`${styles.kpiHelper} ${styles.helperMuted}`}>
                  Em {numberFormatter.format(activeEvents)} evento{activeEvents === 1 ? '' : 's'} ativo{activeEvents === 1 ? '' : 's'}
                </p>
              </div>
            </article>

            <article className={styles.kpiCard}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <i className="bi bi-clock-fill" />
              </span>
              <div className={styles.kpiContent}>
                <p className={styles.kpiLabel}>Reservas pendentes</p>
                <p className={styles.kpiValue}>{numberFormatter.format(pendingOrders)}</p>
                <p className={`${styles.kpiHelper} ${styles.helperWarning}`}>Aguardando pagamento</p>
              </div>
            </article>
          </section>

          <section className={styles.sectionCard}>
            <div className={styles.sectionHeading}>
              <h2 className={styles.sectionTitle}>Vendas por período</h2>
              <div className={styles.periodSelector} role="group" aria-label="Período do gráfico">
                <button
                  className={`${styles.periodButton} ${salesPeriod === 7 ? styles.periodButtonActive : ''}`.trim()}
                  type="button"
                  aria-pressed={salesPeriod === 7}
                  onClick={() => setSalesPeriod(7)}
                >
                  7 dias
                </button>
                <button
                  className={`${styles.periodButton} ${salesPeriod === 30 ? styles.periodButtonActive : ''}`.trim()}
                  type="button"
                  aria-pressed={salesPeriod === 30}
                  onClick={() => setSalesPeriod(30)}
                >
                  30 dias
                </button>
              </div>
            </div>
            <DailySalesChart items={dailySales} periodDays={salesPeriod} />
          </section>

          <section className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Eventos</th>
                    <th scope="col">Data</th>
                    <th scope="col" className={styles.centerCol}>Vendidos</th>
                    <th scope="col" className={styles.centerCol}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map(({ event, dashboard }) => {
                    const sold = dashboard?.financial.dailySales.reduce((sum, item) => sum + item.sold, 0);
                    return (
                      <tr key={event.id}>
                        <td>
                          <div className={styles.eventCell}>
                            <span
                              className={styles.eventThumbnail}
                              aria-hidden="true"
                              style={event.imageUrl ? { backgroundImage: `url("${api.getUri({ url: event.imageUrl })}")` } : undefined}
                            >
                              {!event.imageUrl ? <i className="bi bi-calendar-event-fill" /> : null}
                            </span>
                            <Link className={styles.eventLink} href={`${AppRoutes.PANEL}/${event.id}`}>
                              {event.title}
                            </Link>
                          </div>
                        </td>
                        <td className={styles.dateCol}>{formatEventDate(event.startsAt)}</td>
                        <td className={`${styles.numericCol} ${styles.centerCol}`}>
                          {sold === undefined ? '—' : numberFormatter.format(sold)}
                        </td>
                        <td className={styles.centerCol}>
                          <span className={`${styles.statusBadge} ${eventStatusClass(event.status)}`}>
                            {eventStatusLabel(event.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
