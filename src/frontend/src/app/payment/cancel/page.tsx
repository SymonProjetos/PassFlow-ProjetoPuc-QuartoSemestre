// @ts-nocheck
import { Metadata } from 'next';
import { Suspense } from 'react';
import { PaymentCancelClient } from './PaymentCancelClient';

export const metadata: Metadata = {
  title: 'Pagamento Não Concluído — PassFlow',
  description: 'O processo de pagamento foi cancelado ou interrompido.',
};

export default function Page() {
  return (
    <Suspense fallback={<div style={{ padding: 48, textAlign: 'center' }}>Carregando...</div>}>
      <PaymentCancelClient />
    </Suspense>
  );
}