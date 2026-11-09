import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import AuthProvider from "@/providers/AuthProvider";
import { ErrorHandlerProvider } from "@/providers/ErrorHandlerProvider";
import { NotificationsInitializer } from "@/providers/NotificationsInitializer";
import { ToastProvider } from "@/providers/ToastProvider";
import { NextNavProvider } from "@felipechandiadev/ui";
import "./globals.css";
import { logger } from '@/shared/utils/logger';

// Panel detrás de login: se renderiza por petición. El prerender estático no puede
// resolver useSearchParams del proveedor de navegación de @felipechandiadev/ui.
export const dynamic = 'force-dynamic';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Ventas AyG - panel de administración",
    default: "Ventas AyG - panel de administración",
  },
  description: "PWA para administración de ventas, clientes y multimedia",
  applicationName: "Ventas AyG - panel de administración",
  authors: [{ name: "Sistema AyG" }],
  keywords: ["ventas", "administración", "gestión", "notas", "multimedia"],
  manifest: "/manifest.json",
  themeColor: "#1976D2",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Ventas AyG - panel de administración",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/apple-touch-icon-152.png", sizes: "152x152", type: "image/png" },
      { url: "/icons/apple-touch-icon-167.png", sizes: "167x167", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#1976D2",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CL">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Ventas AyG - panel de administración" />
        <meta name="application-name" content="Ventas AyG - panel de administración" />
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
        
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <NextNavProvider>
          <ToastProvider>
            <ErrorHandlerProvider>
              <AuthProvider>
                <NotificationsInitializer />
                {children}
              </AuthProvider>
            </ErrorHandlerProvider>
          </ToastProvider>
        </NextNavProvider>
        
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
                    logger.debug('[PWA] Service Worker registered:', registration);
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
