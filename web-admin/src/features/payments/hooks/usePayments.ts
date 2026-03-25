"use client";

import { useQuery } from '@tanstack/react-query';
import { paymentsService } from '../services/payments.service';
import type { Payment } from '../types/payment.types';

export function usePayments() {
  const query = useQuery<Payment[]>({
    queryKey: ['payments'],
    queryFn: () => paymentsService.getPayments(),
    initialData: [],
  });

  return {
    payments: query.data ?? [],
    ...query,
  };
}
