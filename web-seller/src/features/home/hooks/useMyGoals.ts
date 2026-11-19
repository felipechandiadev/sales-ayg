'use client';

import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { goalsService, SellerGoal } from '../services/goals.service';

export function useMyGoals() {
  const { data: session } = useSession();

  return useQuery<SellerGoal[], Error>({
    queryKey: ['myGoals', session?.user?.id],
    queryFn: () => goalsService.getMyGoals(session),
    enabled: Boolean(session?.user?.id && session?.user?.accessToken),
    staleTime: 1000 * 60 * 5,
  });
}
