'use client';

import { useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Header } from '@/shared/components/Header';

type HeaderConfig = {
  variant?: 'home' | 'section';
  title?: string;
  showBack?: boolean;
  showNotifications?: boolean;
};

function getHeaderConfig(pathname: string): HeaderConfig {
  if (pathname === '/' || pathname === '/home') {
    return { variant: 'home', showNotifications: true, showBack: false };
  }

  if (pathname.startsWith('/clientes/nuevo')) {
    return { variant: 'section', title: 'Nuevo Cliente', showBack: true };
  }

  if (pathname.startsWith('/clientes')) {
    return { variant: 'section', title: 'Clientes', showBack: false };
  }

  if (pathname.startsWith('/nueva-venta')) {
    return { variant: 'section', title: 'Nota de Venta', showBack: false };
  }

  if (pathname.startsWith('/cobranza')) {
    return { variant: 'section', title: 'Cobranza', showBack: false };
  }

  if (pathname.startsWith('/ventas')) {
    return { variant: 'section', title: 'Historial de Ventas', showBack: false };
  }

  if (pathname.startsWith('/liquidaciones')) {
    return { variant: 'section', title: 'Mis Comisiones', showBack: false };
  }

  if (pathname.startsWith('/rendicion')) {
    return { variant: 'section', title: 'Rendición', showBack: false };
  }


  if (pathname.startsWith('/notificaciones')) {
    return { variant: 'section', title: 'Notificaciones', showBack: false };
  }
  if (pathname.startsWith('/perfil')) {
    return { variant: 'section', title: 'Mi Perfil', showBack: false };
  }

  // Fallback: humanize last segment
  const segment = pathname.split('/').filter(Boolean).pop() || 'App';
  const title = segment
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());

  return { variant: 'section', title, showBack: false };
}

export function MainHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const config = useMemo(() => getHeaderConfig(pathname), [pathname]);

  return (
    <Header
      variant={config.variant ?? 'section'}
      title={config.title}
      showBack={config.showBack}
      onBack={config.showBack ? () => router.back() : undefined}
      showNotifications={config.showNotifications ?? true}
    />
  );
}
