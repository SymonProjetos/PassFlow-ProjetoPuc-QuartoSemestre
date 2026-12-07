'use client';

import { AxiosError } from 'axios';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getEventDashboardApi } from '@/api/dashboard/get-event-dashboard.api';
import { getEventApi } from '@/api/event/get-event.api';
import { Alert } from '@/components/Alert';
import { BarChart } from '@/components/BarChart';
import { Button } from '@/components/Button';
import { KpiCard } from '@/components/KpiCard';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import { formatDate } from '@/utils/helpers/format-date.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { EventDashboardData } from '@/utils/types/dashboard.type';
import type { EventSummary } from '@/utils/types/event.type';
import styles from './EventDashboard.module.css';

const percentFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});

function formatOccupancyRate(rate: number): string {
  const safeRate = Number.isFinite(rate) ? rate : 0;
  return `${percentFormatter.format(safeRate)}%`;
}

function getDashboardErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response?.status === 502) {
    return 'Um dos serviços de relatório está indisponível no momento. Tente novamente em instantes.';
  }
  return getRequestErrorMessage(error, 'Não foi possível carregar os indicadores do evento.');
}

interface EventDashboardProps {
  eventId?: string;
}

/**
 * Tela /painel/[eventId]: indicadores de vendas, receita por setor e evolução
 * de check-ins por hora consumindo a agregação do API Gateway (RF-119).
 */
export function EventDashboard({ eventId: propEventId }: EventDashboardProps) {
  const params = useParams<{ eventId?: string }>();
  const eventId = propEventId ?? params.eventId ?? '';

  const [evento, setEvento] = useState<EventSummary | null>(null);
  const [dashboard, setDashboard] = useState<EventDashboardData | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const buscarDados = useCallback(
    async (modo: 'inicial' | 'refresh') => {
      if (!eventId) return;
      if (modo === 'inicial') setCarregando(true);
      else setAtualizando(true);
      setErro(null);

      try {
        const [dadosDashboard, dadosEvento] = await Promise.all([
          getEventDashboardApi(eventId),
          // Se o catálogo oscilar, ainda exibimos os KPIs com degradação graciosa.
          getEventApi<EventSummary>(eventId).catch(() => null),
        ]);
        setDashboard(dadosDashboard);
        setEvento(dadosEvento);
      } catch (error: unknown) {
        setErro(getDashboardErrorMessage(error));
      } finally {
        if (modo === 'inicial') setCarregando(false);
        else setAtualizando(false);
      }
    },
    [eventId],
  );

  useEffect(() => {
    let ativo = true;
    if (!eventId) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro(null);

    Promise.all([
      getEventDashboardApi(eventId),
      getEventApi<EventSummary>(eventId).catch(() => null),
    ])
      .then(([dadosDashboard, dadosEvento]) => {
        if (!ativo) return;
        setDashboard(dadosDashboard);
        setEvento(dadosEvento);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(getDashboardErrorMessage(error));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [eventId]);

  const mapaSetores = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const setor of evento?.sectors ?? []) {
      mapa.set(setor.id, setor.name);
    }
    return mapa;
  }, [evento]);

  // Soma inteira em centavos antes de formatar: evita erro de ponto flutuante.
  const receitaTotalCentavos = useMemo(
    () => (dashboard ? dashboard.sales.reduce((soma, item) => soma + item.revenueCents, 0) : 0),
    [dashboard],
  );

  const totalVendidos = useMemo(
    () => (dashboard ? dashboard.sales.reduce((soma, item) => soma + item.sold, 0) : 0),
    [dashboard],
  );

  return (
    <main className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Navegação secundária">
        <Link className={styles.backLink} href={AppRoutes.PANEL_EVENTS}>
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Voltar aos eventos
        </Link>
      </nav>

      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>{evento ? evento.title : 'Indicadores do evento'}</h1>
          {evento ? (
            <p className={styles.lead}>
              {formatDate(evento.startsAt)} · {evento.venue.name} ({evento.venue.city})
            </p>
          ) : (
            <p className={styles.lead}>Acompanhamento de vendas e presença em tempo real.</p>
          )}
        </div>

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
      </header>

      {carregando ? <p className={styles.statusText}>Carregando indicadores...</p> : null}

      {!carregando && erro ? <Alert variant="error">{erro}</Alert> : null}

      {!carregando && !erro && dashboard ? (
        <>
          <section className={styles.kpiGrid} aria-label="Indicadores principais">
            <KpiCard
              label="Ingressos emitidos"
              value={String(dashboard.attendance.issued)}
              helper="Ingressos válidos e utilizados"
            />
            <KpiCard
              label="Check-ins"
              value={String(dashboard.attendance.checkedIn)}
              helper="Entradas validadas na portaria"
            />
            <KpiCard
              label="Taxa de ocupação"
              value={formatOccupancyRate(dashboard.attendance.occupancyRate)}
              helper="Proporção de presentes sobre emitidos"
            />
            <KpiCard
              label="Receita total"
              value={formatCurrency(receitaTotalCentavos)}
              helper="Soma dos pedidos pagos"
            />
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Vendas por setor</h2>
            <p className={styles.sectionSubtitle}>
              Volume de ingressos pagos e faturamento consolidado em cada setor.
            </p>

            {dashboard.sales.length === 0 ? (
              <p className={styles.emptyBox}>
                Evento ainda sem vendas confirmadas até o momento.
              </p>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Setor</th>
                      <th scope="col" className={styles.numericCol}>
                        Vendidos
                      </th>
                      <th scope="col" className={styles.numericCol}>
                        Receita
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.sales.map((item) => {
                      const nomeSetor =
                        mapaSetores.get(item.sectorId) ?? `Setor (${item.sectorId})`;
                      return (
                        <tr key={item.sectorId}>
                          <td>{nomeSetor}</td>
                          <td className={styles.numericCol}>{item.sold}</td>
                          <td className={styles.numericCol}>
                            {formatCurrency(item.revenueCents)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row">Total</th>
                      <td className={styles.numericCol}>{totalVendidos}</td>
                      <td className={styles.numericCol}>
                        {formatCurrency(receitaTotalCentavos)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Check-ins por hora</h2>
            <p className={styles.sectionSubtitle}>
              Evolução das entradas registradas na portaria (horário de Brasília).
            </p>
            <BarChart points={dashboard.attendance.timeseries} />
          </section>
        </>
      ) : null}
    </main>
  );
}

