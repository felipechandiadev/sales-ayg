'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { getProductosImagesAction } from '../actions/productos.actions';
import { logger } from '@/shared/utils/logger';

type ImageMap = Record<string, string>;

export function useProductImages(productIds: string[]) {
  const [images, setImages] = useState<ImageMap>({});
  const [isLoading, setIsLoading] = useState(false);
  const prevIdsRef = useRef<string>('');

  // Crear un string estable de los IDs para usar en dependency array
  const idsString = useMemo(() => JSON.stringify(productIds), [productIds]);

  useEffect(() => {
    if (!productIds || productIds.length === 0) {
      setImages({});
      prevIdsRef.current = '';
      return;
    }

    // Only load if the IDs have actually changed
    if (idsString === prevIdsRef.current) {
      return;
    }

    prevIdsRef.current = idsString;

    const loadImages = async () => {
      setIsLoading(true);
      try {
        logger.debug('[useProductImages] Loading images for', productIds.length, 'products');
        const imageMap = await getProductosImagesAction(productIds);
        logger.debug('[useProductImages] Loaded images:', Object.keys(imageMap).length);
        setImages(imageMap);
      } catch (error) {
        console.error('[useProductImages] Error loading images:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadImages();
  }, [idsString, productIds]);

  return { images, isLoading };
}
