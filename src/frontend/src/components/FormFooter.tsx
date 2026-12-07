import Link from 'next/link';
import styles from './FormFooter.module.css';

/** Linha final do cartão: "Já tem uma conta? Entre agora". */
export function FormFooter({
  question,
  actionLabel,
  href,
}: {
  question: string;
  actionLabel: string;
  href: string;
}) {
  return (
    <p className={styles.footer}>
      {question}{' '}
      <Link className={styles.link} href={href}>
        {actionLabel}
      </Link>
    </p>
  );
}
