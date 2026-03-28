import { apiClient } from '@/lib/api/client';

export interface ProductMedia {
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

interface ProductMediaResponse {
  data: ProductMedia[];
  timestamp: string;
}

export const productsMediaService = {
  async getProductImages(productId: string): Promise<ProductMedia[]> {
    const response = await apiClient.get<ProductMediaResponse>(`/media/product/${productId}`);
    return Array.isArray(response?.data) ? response.data : [];
  },
};
