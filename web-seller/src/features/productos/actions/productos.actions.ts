'use server';

import { Producto } from '../types/producto.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';
import { logger } from '@/shared/utils/logger';

const getBackendUrl = () => {
  const url = process.env.BACKEND_API_URL;
  if (!url) {
    throw new Error('BACKEND_API_URL no está configurado');
  }
  return url;
};

export async function getProductosAction(): Promise<Producto[]> {
  try {
    const backendUrl = getBackendUrl();
    const url = `${backendUrl}/products`;
    logger.debug('[getProductosAction] Fetching from backend (server-side)');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('[getProductosAction] Backend error:', response.status, errorData);
      throw new Error(`Backend error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    logger.debug('[getProductosAction] Response received:', Array.isArray(data) ? data.length : 'not-array');

    // Assuming backend returns { data: [...] } or just [...]
    const productos = Array.isArray(data) ? data : (data.data || []);
    return productos;
  } catch (error) {
    console.error('[getProductosAction] Error:', error);
    throw error;
  }
}

export async function getProductoImageAction(productoId: string): Promise<string | null> {
  try {
    const backendUrl = getBackendUrl();
    const url = `${backendUrl}/media/product/${productoId}`;
    logger.debug('[getProductoImageAction] Fetching image for product:', productoId);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      console.warn('[getProductoImageAction] No image found:', response.status);
      return null;
    }

    const data = await response.json();
    logger.debug('[getProductoImageAction] Image data received');

    // Assuming response has array of media, get the first one
    const media = Array.isArray(data) ? data[0] : data.data?.[0] || data;
    if (media && media.cloudflareUrl) {
      return media.cloudflareUrl;
    }
    if (media && media.localPath) {
      return media.localPath;
    }
    return null;
  } catch (error) {
    console.warn('[getProductoImageAction] Error:', error);
    return null;
  }
}

export async function getProductosImagesAction(productoIds: string[]): Promise<Record<string, string>> {
  try {
    const backendUrl = getBackendUrl();
    logger.debug('[getProductosImagesAction] Fetching images for:', productoIds.length, 'productos');

    // Fetch all images in parallel
    const promises = productoIds.map(async (productoId) => {
      try {
        const url = `${backendUrl}/media/product/${productoId}`;
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(await authorizationHeaders()),
          },
          cache: 'no-store',
        });

        if (!response.ok) {
          console.warn('[getProductosImagesAction] No image for product:', productoId);
          return { productoId, imageUrl: null };
        }

        const data = await response.json();
        const media = Array.isArray(data) ? data[0] : data.data?.[0] || data;
        
        let imageUrl: string | null = null;
        if (media && media.cloudflareUrl) {
          imageUrl = media.cloudflareUrl;
        } else if (media && media.localPath) {
          imageUrl = media.localPath;
        }

        return { productoId, imageUrl };
      } catch (error) {
        console.warn('[getProductosImagesAction] Error fetching image for product', productoId, error);
        return { productoId, imageUrl: null };
      }
    });

    const results = await Promise.all(promises);
    
    // Convert array of results to map
    const imageMap: Record<string, string> = {};
    results.forEach(({ productoId, imageUrl }) => {
      if (imageUrl) {
        imageMap[productoId] = imageUrl;
      }
    });

    logger.debug('[getProductosImagesAction] Loaded', Object.keys(imageMap).length, 'images');
    return imageMap;
  } catch (error) {
    console.error('[getProductosImagesAction] Error:', error);
    return {};
  }
}
