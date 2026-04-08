import '@fontsource/material-symbols-outlined';
import '@fontsource/material-symbols-rounded';
import './globals.css';
import type { Metadata } from 'next';
import { Providers } from '@/providers';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Seller App AyG',
  description: 'Aplicación PWA para gestionar notas de venta, clientes y multimedia',
  manifest: '/manifest.json',
  themeColor: '#1976D2',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Seller App AyG',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32', type: 'image/x-icon' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/icons/apple-touch-icon-152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/apple-touch-icon-167.png', sizes: '167x167', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Seller App AyG" />
        <meta name="application-name" content="Seller App AyG" />
        <meta name="msapplication-TileColor" content="#1976D2" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        <meta name="theme-color" content="#1976D2" />
        
        {/* iOS Icons */}
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" sizes="180x180" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon-152.png" sizes="152x152" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon-167.png" sizes="167x167" />
        
        {/* Favicon */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icons/icon-512x512.png" />
        
        {/* Manifest */}
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="max-w-md mx-auto bg-slate-50 min-h-screen font-sans relative overflow-x-hidden selection:bg-blue-100">
        <Providers>{children}</Providers>
        
        {/* Service Worker Registration */}
        <Script
          id="sw-register"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', async () => {
                  try {
                    const registration = await navigator.serviceWorker.register('/sw.js', {
                      scope: '/',
                    });
                    console.log('[PWA] Service Worker registered:', registration);
                  } catch (error) {
                    console.error('[PWA] Service Worker registration failed:', error);
                  }
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
