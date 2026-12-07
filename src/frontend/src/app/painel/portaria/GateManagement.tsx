'use client';

import Link from 'next/link';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import styles from './GatePage.module.css';

/** A gestão não concede ao organizador permissão para registrar entradas. */
export function GateManagement() {
  return (
    <div className={styles.main}>
      <div className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>PORTARIA</span>
          <h1>Gestão de Portaria e Acessos</h1>
          <p>Acompanhe os eventos e prepare a equipe para receber o público.</p>
        </div>
      </div>
      <section className={styles.management} aria-label="Gestão da portaria">
        <article className={styles.managementCard}>
          <i className="bi bi-people" aria-hidden="true" />
          <h2>Equipe da portaria</h2>
          <p>Cadastre os operadores e gerencie suas contas na Gestão de Equipe.</p>
          <Link className={styles.primary} href={AppRoutes.PANEL_SETTINGS}>Gerenciar equipe</Link>
        </article>
        <article className={styles.managementCard}>
          <i className="bi bi-bar-chart" aria-hidden="true" />
          <h2>Eventos e indicadores</h2>
          <p>Consulte os indicadores disponíveis para seu perfil no painel de eventos.</p>
          <Link className={styles.primary} href={AppRoutes.PANEL_EVENTS}>Acessar painel de eventos</Link>
        </article>
      </section>
      <section className={styles.operatorNotice} aria-labelledby="operator-access">
        <i className="bi bi-qr-code-scan" aria-hidden="true" />
        <div>
          <h2 id="operator-access">Leitura e validação de ingressos</h2>
          <p>Para registrar entradas, o colaborador deve entrar com a própria conta de operador de portaria. A leitura do QR Code ou a validação manual registra a entrada e impede a reutilização do ingresso.</p>
        </div>
      </section>
    </div>
  );
}
