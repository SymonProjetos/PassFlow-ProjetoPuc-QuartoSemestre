import { Suspense } from 'react';
import { RequireAuth } from '@/components/RequireAuth';
import { CheckoutPage } from './CheckoutPage';

export const metadata = {
  title: 'Checkout & Reserva — PassFlow',
  description: 'Reserva temporária de assentos e pagamento seguro.',
};

export default function Page() {
  return (
    <RequireAuth>
      <Suspense fallback={<div style={{ padding: 48, textAlign: 'center' }}>Carregando checkout...</div>}>
        <CheckoutPage />
      </Suspense>
    </RequireAuth>
  );
}

