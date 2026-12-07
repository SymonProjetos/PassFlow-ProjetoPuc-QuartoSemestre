import styles from './KpiCard.module.css';

interface KpiCardProps {
  label: string;
  value: string;
  helper?: string;
}

/** Cartão de indicador numérico usado no Dashboard de eventos (RF-119). */
export function KpiCard({ label, value, helper }: KpiCardProps) {
  return (
    <article className={styles.card}>
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
      {helper ? <p className={styles.helper}>{helper}</p> : null}
    </article>
  );
}

