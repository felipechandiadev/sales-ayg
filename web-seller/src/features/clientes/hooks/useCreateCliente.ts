'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Cliente } from '../types/cliente.types';
import { createClienteAction } from '../actions/clientes.actions';
import { logger } from '@/shared/utils/logger';

interface CreateClienteInput {
  name: string;
  phone: string;
  email: string;
  address: string;
  documentNumber?: string;
  paymentTermsDays?: number;
}

export function useCreateCliente() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation<Cliente, Error, CreateClienteInput>({
    mutationFn: async (payload: CreateClienteInput) => {
      // Verify session exists before calling server action
      if (!session?.user?.id) {
        console.error('[useCreateCliente] Session check failed:', {
          hasSession: !!session,
          hasUserId: !!session?.user?.id,
        });
        throw new Error('Usuario no autenticado');
      }

      logger.debug('[useCreateCliente] Creating cliente');

      try {
        // Call Server Action instead of service
        return await createClienteAction(payload);
      } catch (error: any) {
        console.error('[useCreateCliente] Mutation error:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      // Invalidate all clientes queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      router.push('/clientes');
    },
    onError: (error) => {
      console.error('[useCreateCliente] Mutation failed:', error.message);
    },
  });
}
