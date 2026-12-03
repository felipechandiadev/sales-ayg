'use client';

import React from 'react';
import { SessionProvider } from 'next-auth/react';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { SessionGuard } from './SessionGuard';
import { NotificationProvider } from '@/features/notifications/context/NotificationProvider';

const queryClient = new QueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // Cada 4 minutos se vuelve a leer la sesión: así la cookie recibe el access token renovado (dura 15 min).
    <SessionProvider refetchInterval={4 * 60}>
      <QueryClientProvider client={queryClient}>
        <SessionGuard>
          <NotificationProvider>
            {children}
          </NotificationProvider>
        </SessionGuard>
      </QueryClientProvider>
    </SessionProvider>
  );
}
