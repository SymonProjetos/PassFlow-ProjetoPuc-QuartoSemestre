import type { Metadata, Viewport } from 'next';
import 'bootstrap-icons/font/bootstrap-icons.css';
import '@/styles/globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { AuthProvider } from '@/providers/auth.provider';
import { LocationProvider } from '@/providers/location.provider';
import { baloo, roboto } from '@/styles/fonts';

export const metadata: Metadata = {
  title: { default: 'PassFlow', template: '%s · PassFlow' },
  description: 'Compre, gerencie e valide ingressos de eventos na plataforma PassFlow.',
};

export const viewport: Viewport = {
  themeColor: '#002e62',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${roboto.variable} ${baloo.variable}`}>
      <body>
        <AuthProvider>
          <LocationProvider>
            <SiteHeader />
            {children}
          </LocationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}