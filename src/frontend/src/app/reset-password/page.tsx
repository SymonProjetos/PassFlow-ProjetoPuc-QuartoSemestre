import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from './ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Criar nova senha',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

/**
 * Destino do link enviado por e-mail (PASSWORD_RESET_URL no backend):
 * http://localhost:3100/reset-password?token=...
 * O caminho precisa continuar exatamente este.
 */
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
