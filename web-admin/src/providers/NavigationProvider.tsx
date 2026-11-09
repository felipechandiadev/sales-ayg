'use client';

import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { NavProvider } from '@felipechandiadev/ui';

/**
 * Puente entre Next.js y el contexto de navegación de @felipechandiadev/ui.
 *
 * No usa el NextNavProvider del paquete: ese envuelve los hijos en un Suspense con
 * fallback={children}, así que si un hijo suspende el Tabs o el DataGrid se renderizan
 * sin contexto y lanzan. La app es dinámica (force-dynamic en el layout raíz), así que
 * useSearchParams no necesita ese Suspense.
 */
export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useMemo(() => new URLSearchParams(searchParams.toString()), [searchParams]);

  return (
    <NavProvider router={router} pathname={pathname} searchParams={params}>
      {children}
    </NavProvider>
  );
}
