import Image from 'next/image';
import Link from 'next/link';
import styles from './Logo.module.css';

/** Proporção do logotipo completo da marca (public/img/passflow-logo.png, 2076x378). */
const RATIO = 2076 / 378;

/**
 * Logotipo completo do PassFlow (símbolo do ingresso + "PassFlow"), usado inteiro
 * a partir do arquivo oficial da marca — sem recompor ícone e texto separados.
 */
export function Logo({
  size = 'default',
  href = '/',
}: {
  size?: 'default' | 'small';
  href?: string;
}) {
  const height = size === 'small' ? 26 : 32;
  const image = (
    <Image
      src="/img/passflow-logo.png"
      alt="PassFlow"
      width={Math.round(height * RATIO)}
      height={height}
      priority
      className={styles.image}
    />
  );
  const className = `${styles.logo} ${size === 'small' ? styles.small : ''}`.trim();

  return href ? (
    <Link href={href} className={className} aria-label="PassFlow — página inicial">
      {image}
    </Link>
  ) : (
    <span className={className}>{image}</span>
  );
}
