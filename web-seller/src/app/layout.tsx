import '@fontsource/material-symbols-outlined';
import '@fontsource/material-symbols-rounded';
import './globals.css';
import type { Metadata } from 'next';
import { Providers } from '@/providers';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Sales AYG - Vendedor',
  description: 'PWA para vendedores AYG',
  manifest: '/manifest.json',
  themeColor: '#1e293b',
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
        <meta name="apple-mobile-web-app-title" content="Sales AYG" />
        <meta name="application-name" content="Sales AYG" />
        <meta name="msapplication-TileColor" content="#1e293b" />
        <meta name="theme-color" content="#1e293b" />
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
