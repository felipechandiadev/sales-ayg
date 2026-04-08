'use client';

import { useMutation } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { createNotaVentaAction } from '../actions/crear-nota-venta.action';

interface CreateNotaVentaPayload {
  customerId: string;
  productos: Array<{
    productoId: string;
    productName: string;
    cantidad: number;
    precioUnitario: number;
  }>;
  notas?: string;
  mediaFiles?: File[];
}

interface NotaVentaResponse {
  id: string;
  documentNumber: string;
  amount: number;
}

export function useCreateNotaVenta() {
  const { data: session } = useSession();

  return useMutation({
    mutationFn: async (payload: CreateNotaVentaPayload) => {
      if (!session?.user?.id) {
        throw new Error('Usuario no autenticado');
      }

      console.log('[useCreateNotaVenta] Creating nota venta for:', payload.customerId);
      const result = await createNotaVentaAction(payload);
      console.log('[useCreateNotaVenta] Success:', result.documentNumber);
      return result as NotaVentaResponse;
    },
  });
}
