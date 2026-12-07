import localFont from 'next/font/local';

/**
 * Fontes servidas pelo próprio projeto (public/fonts): o build não depende de
 * acesso ao Google Fonts e a primeira pintura não espera um domínio externo.
 * Arquivos variáveis, subconjuntos latin e latin-ext.
 */


/** Roboto — tipografia de todo o produto. */
export const roboto = localFont({
  src: [
    { path: '../../public/fonts/roboto-latin.woff2', style: 'normal' },
    { path: '../../public/fonts/roboto-latin-ext.woff2', style: 'normal' },
  ],
  weight: '100 900',
  display: 'swap',
  variable: '--font-roboto',
  fallback: ['system-ui', 'Arial', 'sans-serif'],
});

/** Baloo Bhaina 2 — exclusiva do logotipo PassFlow. */
export const baloo = localFont({
  src: [
    { path: '../../public/fonts/baloo-bhaina-latin.woff2', style: 'normal' },
    { path: '../../public/fonts/baloo-bhaina-latin-ext.woff2', style: 'normal' },
  ],
  weight: '400 800',
  display: 'swap',
  variable: '--font-baloo',
  fallback: ['system-ui', 'Arial', 'sans-serif'],
});
