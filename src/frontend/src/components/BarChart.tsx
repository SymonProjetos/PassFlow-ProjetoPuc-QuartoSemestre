import { formatDate, formatHour } from '@/utils/helpers/format-date.helper';
import type { CheckinTimeseriesPoint } from '@/utils/types/dashboard.type';
import styles from './BarChart.module.css';

interface BarChartProps {
  points: CheckinTimeseriesPoint[];
  caption?: string;
}

/**
 * Gráfico de barras em CSS puro para a série horária de check-ins (RF-119).
 * Acompanha uma <table> oculta (.sr-only) para leitores de tela.
 */
export function BarChart({ points, caption = 'Check-ins realizados por hora' }: BarChartProps) {
  if (points.length === 0) {
    return <p className={styles.empty}>Nenhum check-in registrado até o momento.</p>;
  }

  const maxCount = Math.max(...points.map((point) => point.count), 1);

  return (
    <div className={styles.wrapper}>
      <div className={styles.chart} aria-hidden="true">
        {points.map((point) => {
          const heightPercent = Math.round((point.count / maxCount) * 100);
          const hourLabel = formatHour(point.time);
          const fullLabel = `${formatDate(point.time)}: ${point.count} check-in(s)`;

          return (
            <div key={point.time} className={styles.column} title={fullLabel}>
              <span className={styles.count}>{point.count}</span>
              <div className={styles.track}>
                <div className={styles.bar} style={{ height: `${heightPercent}%` }} />
              </div>
              <span className={styles.hour}>{hourLabel}</span>
            </div>
          );
        })}
      </div>

      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Horário</th>
            <th scope="col">Check-ins</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.time}>
              <td>{formatDate(point.time)}</td>
              <td>{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

