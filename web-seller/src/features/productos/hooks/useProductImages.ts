'use client';

import { useEffect, useState, useRef } from 'react';
import { getProductosImagesAction } from '../actions/productos.actions';

type ImageMap = Record<string, string>;

export function useProductImages(productIds: string[]) {
  const [images, setImages] = useState<ImageMap>({});
  const [isLoading, setIsLoading] = useState(false);
  const prevIdsRef = useRef<string>('');

  useEffect(() => {
    if (!productIds || productIds.length === 0) {
      setImages({});
      prevIdsRef.current = '';
      return;
    }

    // Create a stable string representation of the IDs to detect real changes
    const currentIdsString = JSON.stringify(productIds);
    
    // Only load if the IDs have actually changed
    if (currentIdsString === prevIdsRef.current) {
      return;
    }

    prevIdsRef.current = currentIdsString;

    const loadImages = async () => {
      setIsLoading(true);
      try {
        console.log('[useProductImages] Loading images for', productIds.length, 'products');
        const imageMap = await getProductosImagesAction(productIds);
        console.log('[useProductImages] Loaded images:', Object.keys(imageMap).length);
        setImages(imageMap);
      } catch (error) {
        console.error('[useProductImages] Error loading images:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadImages();
  }, [productIds]);

  return { images, isLoading };
}
