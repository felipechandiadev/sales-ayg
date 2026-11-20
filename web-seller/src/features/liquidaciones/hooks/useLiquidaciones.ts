'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { liquidacionesService, type CommissionStatement, type CommissionStatementDetail } from '../services/liquidaciones.service';

export function useMyStatements() {
  const { token } = useAuth();
  return useQuery<CommissionStatement[]>({
    queryKey: ['commissionStatements', token],
    queryFn: () => liquidacionesService.getMine(token as string),
    enabled: !!token,
    staleTime: 1000 * 60,
  });
}

export function useStatementDetail(id: string | null) {
  const { token } = useAuth();
  return useQuery<CommissionStatementDetail>({
    queryKey: ['commissionStatement', id, token],
    queryFn: () => liquidacionesService.getDetail(token as string, id as string),
    enabled: !!token && !!id,
    staleTime: 1000 * 60,
  });
}
