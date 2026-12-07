// @ts-nocheck

import { Suspense } from 'react';
import Link from 'next/link';
import { RequireAuth } from '@/components/RequireAuth';
import { Button } from '@/components/Button';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import styles from '../PaymentResult.module.css';

export const metadata = {
  title: 'Pagamento Confirmado — PassFlow',
  description: 'Seu pagamento foi aprovado com sucesso.',
};

function SuccessContent() {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-label="Confirmação de Pagamento">
        <div className={styles.iconSuccess}>
          <i className="bi bi-check-lg" aria-hidden="true" />
        </div>
        <h1 className={styles.title}>Pagamento Confirmado!</h1>
        <p className={styles.description}>
          O gateway de pagamento confirmou a transação. Os seus ingressos foram emitidos e já estão disponíveis na sua Carteira Digital.
        </p>

        <div className={styles.detailsBox}>
          <div className={styles.detailsRow}>
            <span className={styles.detailsLabel}>Status do Pedido:</span>
            <span className={styles.detailsValue} style={{ color: 'var(--pf-success)' }}>
              Pago / Aprovado
            </span>
          </div>
          <div className={styles.detailsRow}>
            <span className={styles.detailsLabel}>Emissão:</span>
            <span className={styles.detailsValue}>Ingressos com QR Code prontos</span>
          </div>
          <div className={styles.detailsRow}>
            <span className={styles.detailsLabel}>Confirmação:</span>
            <span className={styles.detailsValue}>Comprovante enviado por e-mail</span>
          </div>
        </div>

        <div className={styles.actions}>
          <Link href={AppRoutes.WALLET} style={{ width: '100%' }}>
            <Button variant="primary">
              Acessar Minha Carteira de Ingressos
            </Button>
          </Link>
          <Link href={AppRoutes.HOME} style={{ width: '100%' }}>
            <Button variant="outline">
              Voltar ao Início
            </Button>
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function Page() {
  return (
    <RequireAuth>
      <Suspense fallback={<div style={{ padding: 48, textAlign: 'center' }}>Carregando confirmação...</div>}>
        <SuccessContent />
      </Suspense>
    </RequireAuth>
  );
}