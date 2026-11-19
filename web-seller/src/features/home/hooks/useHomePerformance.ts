'use client';

import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { homeService, HomePerformanceData } from '../services/home.service';

export function useHomePerformance() {
  const { data: session } = useSession();

  return useQuery<HomePerformanceData, Error, HomePerformanceData>({
    queryKey: ['homePerformance', session?.user?.id],
    queryFn: async () => {
      if (!session) {
        throw new Error('No session data');
      }

      return homeService.getHomePerformance(session);
    },
    enabled: Boolean(session?.user?.id && session?.user?.accessToken),
    staleTime: 1000 * 60 * 5,
    // placeholderData, no initialData: con initialData el valor en cero cuenta como dato fresco durante
    // todo el staleTime y nunca se consultaba al servidor.
    placeholderData: {
      ventasMes: 0,
      recaudadoMes: 0,
      comisionTotal: 0,
    },
  });
}
