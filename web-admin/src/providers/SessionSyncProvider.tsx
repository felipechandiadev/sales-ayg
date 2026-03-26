'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useAuthStore } from '@/features/auth/store/auth.store';

/**
 * Component que sincroniza la sesión de NextAuth al Zustand store
 * Debe ser usado en el layout root para que esté disponible en toda la app
 */
export default function SessionSyncProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const setToken = useAuthStore((state) => state.setToken);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);

  // Sincronizar sesión a Zustand cuando cambia
  useEffect(() => {
    if (session?.user && (session.user as any).accessToken) {
      const accessToken = (session.user as any).accessToken;
      setToken(accessToken);
      
      setUser({
        id: (session.user as any).id,
        userName: session.user.name || '',
        mail: session.user.email || '',
        role: (session.user as any).role || '',
      });
    } else if (status === 'unauthenticated') {
      logout();
    }
  }, [session, status, setToken, setUser, logout]);

  return <>{children}</>;
}
