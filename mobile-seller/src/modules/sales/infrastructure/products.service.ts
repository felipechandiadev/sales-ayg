import { apiClient } from '@lib/apiClient';
import type { Product, GetProductsParams, GetProductsResponse } from '../domain/sales.model';

export const productsService = {
  async getProducts(params: GetProductsParams = {}): Promise<GetProductsResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.limit) query.set('limit', params.limit.toString());
    if (params.page) query.set('offset', (((params.page || 1) - 1) * (params.limit || 10)).toString());

    const url = `/products${query.toString() ? `?${query.toString()}` : ''}`;
    const response = await apiClient.get(url);
    return response;
  },

  async getProduct(id: string): Promise<Product> {
    return apiClient.get(`/products/${id}`);
  },
};
