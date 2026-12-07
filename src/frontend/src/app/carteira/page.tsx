import { Suspense } from 'react';
import { RequireAuth } from '@/components/RequireAuth';
import { WalletPage } from './WalletPage';

export const metadata = {
  title: 'Meus Ingressos',
  description: 'Seus ingressos comprados, QR Codes e histórico de compras.',
};

export default function Page() {
  return (
    <RequireAuth>
      <Suspense fallback={<div style={{ padding: 48, textAlign: 'center' }}>Carregando carteira...</div>}>
        <WalletPage />
      </Suspense>
    </RequireAuth>
  );
}