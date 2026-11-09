'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { getClienteByIdAction } from '../actions/clientes.actions';
import { Cliente } from '../types/cliente.types';
import { logger } from '@/shared/utils/logger';

export function useCliente(id: string | undefined) {
  const { data: session, status } = useSession();

  return useQuery<Cliente | undefined, Error>({
    queryKey: ['cliente', id],
    queryFn: async () => {
      if (!id) {
        throw new Error('Client ID is required');
      }

      if (status !== 'authenticated') {
        console.error('[useCliente] Not authenticated');
        throw new Error('Usuario no autenticado');
      }

      logger.debug('[useCliente] Fetching cliente:', id);
      
      try {
        // Call Server Action instead of service
        const cliente = await getClienteByIdAction(id);
        logger.debug('[useCliente] Successfully fetched cliente');
        return cliente;
      } catch (error) {
        console.error('[useCliente] Error fetching cliente:', error);
        throw error;
      }
    },
    enabled: status === 'authenticated' && !!id,
    retry: 1,
  });
}
