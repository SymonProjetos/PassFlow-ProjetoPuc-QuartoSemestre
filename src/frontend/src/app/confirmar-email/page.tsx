import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ConfirmEmailForm } from './ConfirmEmailForm';

export const metadata: Metadata = {
  title: 'Confirmar novo e-mail',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

/**
 * Destino do link enviado ao NOVO e-mail (EMAIL_CHANGE_URL no backend):
 * http://localhost:3100/confirmar-email?token=...
 * O caminho precisa continuar exatamente este.
 */
export default function ConfirmEmailPage() {
  return (
    <Suspense>
      <ConfirmEmailForm />
    </Suspense>
  );
}
