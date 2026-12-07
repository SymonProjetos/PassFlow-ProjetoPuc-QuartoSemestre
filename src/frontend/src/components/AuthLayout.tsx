import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './AuthLayout.module.css';

/**
 * Layout das telas de identidade (login, cadastro, recuperação de senha):
 * ilustração à esquerda e cartão do formulário à direita, como nos wireframes.
 */
export function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.wrapper}>
      <div className={styles.art}>
        <Image
          src="/img/passflow-portaria.png"
          alt="Ilustração: pessoa apresentando o ingresso digital para a equipe de portaria"
          width={1040}
          height={693}
          priority
          sizes="(max-width: 900px) 0px, 520px"
        />
      </div>

      <div className={styles.cardColumn}>
        <section className={styles.card}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 className={styles.title}>{title}</h1>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
          <div className={styles.body}>{children}</div>
        </section>
      </div>
    </main>
  );
}
