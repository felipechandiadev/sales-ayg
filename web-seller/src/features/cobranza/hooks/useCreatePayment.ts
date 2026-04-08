'use client';

/**
 * useCreatePayment Hook
 * Creates a new payment (full or partial)
 */

import { useMutation } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { paymentsService } from '../services/payments.service';
import type { CreatePaymentDTO, PaymentResponse } from '../types/cobranza.types';

export function useCreatePayment() {
  const { data: session } = useSession();
  const token = session?.user?.accessToken as string;

  const { mutate, mutateAsync, isPending, error, data, reset } = useMutation<
    PaymentResponse,
    Error,
    CreatePaymentDTO
  >({
    mutationFn: async (payload) => {
      if (!token) {
        throw new Error('No authentication token available');
      }
      return await paymentsService.createPayment(payload, token);
    },
  });

  return {
    createPayment: mutate,
    createPaymentAsync: mutateAsync,
    isPending,
    error: error as Error | null,
    data,
    reset,
  };
}
