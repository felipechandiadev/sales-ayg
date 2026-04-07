'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ventasService, type Venta } from '../services/ventas.service';

export function useVentas() {
  const { token } = useAuth();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const query = useQuery<Venta[]>({
    queryKey: ['ventas', token],
    queryFn: () => ventasService.getMisVentas(token || undefined),
    initialData: [],
    enabled: isHydrated && !!token,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  // Filter to only current month
  const ventasDelMes = (query.data || []).filter((venta) => {
    const ventaDate = new Date(venta.fecha);
    const now = new Date();
    
    return (
      ventaDate.getMonth() === now.getMonth() &&
      ventaDate.getFullYear() === now.getFullYear()
    );
  });

  return {
    ventas: ventasDelMes,
    isLoading: query.isLoading,
    error: query.error,
    isFetching: query.isFetching,
  };
}
