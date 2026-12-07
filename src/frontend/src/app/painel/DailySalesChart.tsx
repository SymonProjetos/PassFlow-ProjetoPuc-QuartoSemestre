import type { DailySalesPoint } from '@/utils/types/dashboard.type';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import styles from './DailySalesChart.module.css';

interface DailySalesChartProps {
  items: DailySalesPoint[];
  periodDays?: 7 | 30;
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

function formatDateLabel(date: string): string {
  const parsed = new Date(`${date}T12:00:00-03:00`);
  return Number.isNaN(parsed.getTime()) ? date : dateFormatter.format(parsed);
}

function fillDaysWithoutSales(items: DailySalesPoint[], periodDays?: number): DailySalesPoint[] {
  const byDate = new Map(items.map((item) => [item.date, item]));
  const ordered = [...items].sort((left, right) => left.date.localeCompare(right.date));
  if (ordered.length === 0) return ordered;

  const end = new Date(`${ordered[ordered.length - 1].date}T00:00:00.000Z`);
  const cursor = periodDays
    ? new Date(end.getTime())
    : new Date(`${ordered[0].date}T00:00:00.000Z`);
  if (periodDays) cursor.setUTCDate(cursor.getUTCDate() - periodDays + 1);
  if (!periodDays && ordered.length < 2) return ordered;

  const result: DailySalesPoint[] = [];
  while (cursor <= end) {
    const date = cursor.toISOString().slice(0, 10);
    result.push(byDate.get(date) ?? {
      date,
      sold: 0,
      revenueCents: 0,
      saleOrders: 0,
      processingFeesCents: 0,
      feeOrders: 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return result;
}

export function DailySalesChart({ items, periodDays }: DailySalesChartProps) {
  const points = fillDaysWithoutSales(items, periodDays);
  if (points.length === 0) {
    return <p className={styles.empty}>Ainda não há vendas pagas no período selecionado.</p>;
  }

  const width = 960;
  const height = 340;
  const padding = { top: 20, right: 24, bottom: 44, left: 52 };
  const baseline = height - padding.bottom;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = baseline - padding.top;
  const observedMax = Math.max(0, ...points.map(({ sold }) => sold));
  const rawStep = Math.max(5, Math.ceil(Math.max(1, observedMax) / 4 / 5) * 5);
  const maxSold = rawStep * 4;
  const coordinates = points.map((point, index) => ({
    ...point,
    x: points.length === 1
      ? padding.left + plotWidth / 2
      : padding.left + (index / (points.length - 1)) * plotWidth,
    y: baseline - (point.sold / maxSold) * plotHeight,
  }));
  const linePath = coordinates.map(({ x, y }, index) => {
    if (index === 0) return `M ${x} ${y}`;
    const previous = coordinates[index - 1];
    const middleX = (previous.x + x) / 2;
    return `C ${middleX} ${previous.y}, ${middleX} ${y}, ${x} ${y}`;
  }).join(' ');
  const areaPath = `${linePath} L ${coordinates[coordinates.length - 1].x} ${baseline} L ${coordinates[0].x} ${baseline} Z`;
  const labelStep = Math.max(1, Math.ceil(coordinates.length / 7));
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const pointRadius = points.length > 14 ? 3 : 4;

  return (
    <div className={styles.wrapper}>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Ingressos vendidos por dia, com receita bruta em cada ponto"
      >
        {yTicks.map((fraction) => {
          const y = baseline - fraction * plotHeight;
          return (
            <g key={fraction}>
              {fraction === 0 ? (
                <line className={styles.gridLine} x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              ) : null}
              <text className={styles.axisLabel} x={padding.left - 12} y={y + 4} textAnchor="end">
                {Math.round(maxSold * fraction).toLocaleString('pt-BR')}
              </text>
            </g>
          );
        })}
        <path className={styles.area} d={areaPath} />
        <path className={styles.line} d={linePath} />
        {coordinates.map((point, index) => (
          <g key={point.date}>
            <title>{`${formatDateLabel(point.date)}: ${point.sold.toLocaleString('pt-BR')} ingressos · receita ${formatCurrency(point.revenueCents)}`}</title>
            <circle className={styles.point} cx={point.x} cy={point.y} r={pointRadius} />
            {index % labelStep === 0 || index === coordinates.length - 1 ? (
              <text className={styles.axisLabel} x={point.x} y={height - 14} textAnchor="middle">
                {formatDateLabel(point.date)}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </div>
  );
}
