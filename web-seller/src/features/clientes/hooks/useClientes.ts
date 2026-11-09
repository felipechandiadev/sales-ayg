'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { getClientesAction } from '../actions/clientes.actions';
import { Cliente } from '../types/cliente.types';
import { logger } from '@/shared/utils/logger';

export function useClientes() {
  const { data: session, status } = useSession();

  const result = useQuery<Cliente[], Error>({
    queryKey: ['clientes', session?.user?.id],
    queryFn: async () => {
      logger.debug('[useClientes.queryFn] Status:', status, ' | Has session:', !!session);

      if (!session?.user?.id) {
        const err = new Error('Usuario no autenticado - faltan datos de sesión');
        console.error('[useClientes.queryFn]', err.message, {
          hasSession: !!session,
          hasUserId: !!session?.user?.id,
        });
        throw err;
      }

      logger.debug('[useClientes.queryFn] Calling server action to fetch clientes');
      
      try {
        // Call Server Action instead of direct fetch
        const clientes = await getClientesAction();
        logger.debug('[useClientes.queryFn] Successfully fetched clientes:', clientes.length);
        return clientes;
      } catch (error: any) {
        console.error('[useClientes.queryFn] Caught error:', error.message);
        throw error;
      }
    },
    enabled: status === 'authenticated' && !!session?.user?.id,
    staleTime: 1000 * 60 * 2,
    retry: 1,
    retryDelay: 1000,
  });

  // Log final error for debugging
  if (result.isError) {
    console.error('[useClientes] Query failed:', result.error?.message);
  }

  return {
    ...result,
    data: result.data ?? [],
  };
}
