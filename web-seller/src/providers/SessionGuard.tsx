'use client';

import { useEffect } from 'react';
import { signOut, useSession } from 'next-auth/react';

/** Si no se pudo renovar la sesión (refresh token vencido o revocado), vuelve al inicio de sesión. */
export function SessionGuard({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  useEffect(() => {
    if (session?.error === 'RefreshAccessTokenError') signOut({ callbackUrl: '/login' });
  }, [session?.error]);
  return <>{children}</>;
}
