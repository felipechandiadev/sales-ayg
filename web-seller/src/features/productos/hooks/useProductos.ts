'use client';

import { useQuery } from '@tanstack/react-query';
import { getProductosAction, getProductoImageAction } from '../actions/productos.actions';
import { Producto } from '../types/producto.types';
import { logger } from '@/shared/utils/logger';

export function useProductos() {
  const result = useQuery<Producto[], Error>({
    queryKey: ['productos'],
    queryFn: async () => {
      logger.debug('[useProductos.queryFn] Calling server action to fetch productos');
      try {
        const productos = await getProductosAction();
        logger.debug('[useProductos.queryFn] Successfully fetched productos:', productos.length);
        return productos;
      } catch (error) {
        console.error('[useProductos.queryFn] Error:', error instanceof Error ? error.message : error);
        throw error;
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
    retryDelay: 1000,
  });

  if (result.isError) {
    console.error('[useProductos] Query failed:', result.error?.message);
  }

  return {
    ...result,
    data: result.data ?? [],
  };
}

export function useProductoImage(productoId: string) {
  const result = useQuery<string | null, Error>({
    queryKey: ['productoImage', productoId],
    queryFn: async () => {
      logger.debug('[useProductoImage.queryFn] Fetching image for product:', productoId);
      try {
        const imageUrl = await getProductoImageAction(productoId);
        logger.debug('[useProductoImage.queryFn] Image URL:', imageUrl);
        return imageUrl;
      } catch (error) {
        console.warn('[useProductoImage.queryFn] Error:', error instanceof Error ? error.message : error);
        return null;
      }
    },
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: 0, // Don't retry if image fails
    enabled: !!productoId,
  });

  return {
    ...result,
    data: result.data ?? null,
  };
}
