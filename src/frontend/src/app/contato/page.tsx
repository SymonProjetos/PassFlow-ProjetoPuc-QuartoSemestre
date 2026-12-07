import type { Metadata } from 'next';
import styles from '../InfoPage.module.css';

export const metadata: Metadata = { title: 'Contato' };

/** Destino do item "Contato" do cabeçalho. */
export default function ContatoPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Contato</h1>
      <p className={styles.lead}>Fale com a equipe do PassFlow.</p>

      <section className={styles.card}>
        <ul className={styles.list}>
          <li>
            <p className={styles.term}>Suporte ao cliente</p>
            <p className={styles.detail}>suporte@passflow.com.br</p>
          </li>
          <li>
            <p className={styles.term}>Organizadores de eventos</p>
            <p className={styles.detail}>eventos@passflow.com.br</p>
          </li>
          <li>
            <p className={styles.term}>Encarregado de dados (LGPD)</p>
            <p className={styles.detail}>privacidade@passflow.com.br</p>
          </li>
        </ul>
      </section>
    </main>
  );
}
