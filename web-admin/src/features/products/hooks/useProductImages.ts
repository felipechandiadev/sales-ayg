'use client';

import { useEffect, useState } from 'react';
import { getProductImagesAction } from '../actions/products.action';
import { logger } from '@/shared/utils/logger';

interface Media {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  cloudflareUrl?: string;
  localPath?: string;
  storageType: 'CLOUDFLARE' | 'LOCAL';
  entityType: string;
  entityId: string;
  createdAt: string;
  updatedAt: string;
}

interface UseProductImagesReturn {
  images: Media[];
  primaryImageUrl: string | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch product images from the Media API
 * Images are stored in the Media table with entityType='product' and entityId=productId
 * Data source: Server Action -> Products Service -> apiClient -> Backend
 * 
 * @param productId - The product ID to fetch images for
 * @param refreshKey - Optional refresh trigger (update this to force refetch)
 */
export function useProductImages(productId: string, refreshKey?: string | number): UseProductImagesReturn {
  const [images, setImages] = useState<Media[]>([]);
  const [primaryImageUrl, setPrimaryImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchImages = async () => {
    if (!productId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getProductImagesAction(productId);

      if (!result.success) {
        throw new Error(result.error || 'No se pudieron cargar las imagenes');
      }

      const mediaArray = result.data || [];

      logger.debug(`[useProductImages] Fetched ${mediaArray.length} images for product ${productId}`);
      setImages(mediaArray);

      // Set primary image (first one if available)
      if (mediaArray.length > 0) {
        const firstImage = mediaArray[0];
        const imageUrl = firstImage.cloudflareUrl || firstImage.localPath || null;
        logger.debug(`[useProductImages] Primary image URL:`, imageUrl);
        setPrimaryImageUrl(imageUrl);
      } else {
        setPrimaryImageUrl(null);
      }
    } catch (err) {
      console.error('[useProductImages] Error fetching product images:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setPrimaryImageUrl(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, [productId, refreshKey]);

  return {
    images,
    primaryImageUrl,
    loading,
    error,
    refetch: fetchImages,
  };
}
