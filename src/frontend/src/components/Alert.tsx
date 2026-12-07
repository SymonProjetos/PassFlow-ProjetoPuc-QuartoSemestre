import type { ReactNode } from 'react';
import styles from './Alert.module.css';

/**
 * Aviso de resultado da operação.
 * `role="alert"` faz o leitor de tela anunciar o erro assim que ele aparece.
 */
export function Alert({
  variant,
  children,
}: {
  variant: 'error' | 'success';
  children: ReactNode;
}) {
  return (
    <div className={`${styles.alert} ${styles[variant]}`} role="alert">
      <i
        className={`bi ${variant === 'error' ? 'bi-exclamation-circle' : 'bi-check-circle'}`}
        aria-hidden="true"
      />
      <p className={styles.text}>{children}</p>
    </div>
  );
}
