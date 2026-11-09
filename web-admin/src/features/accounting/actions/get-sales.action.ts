'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { Sale, SalesResponse } from '../types/accounting.types';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export interface GetSalesResponse {
  data: Sale[];
  total: number;
  page: number;
  limit: number;
}

export async function getSalesAction(
  page = 1,
  limit = 25,
  sortField?: string,
  sort?: 'asc' | 'desc',
  search?: string,
  filters?: string,
  filtration?: string,
): Promise<GetSalesResponse> {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !(session.user as any)?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const url = new URL(`${API_URL}/transactions/sales`);
    url.searchParams.set('page', String(page));
    url.searchParams.set('limit', String(limit));
    if (sortField) url.searchParams.set('sortField', sortField);
    if (sort) url.searchParams.set('sort', sort);
    if (search) url.searchParams.set('search', search);
    if (filters) url.searchParams.set('filters', filters);
    if (filtration) url.searchParams.set('filtration', filtration);

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${(session.user as any).accessToken}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 10 },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getSalesAction] Backend error:', response.status, errorText);
      if (response.status === 401) {
        throw new Error('UNAUTHORIZED');
      }
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }

    const result = (await response.json()) as SalesResponse;
    return {
      data: result.data || [],
      total: result.total || 0,
      page: result.page || page,
      limit: result.limit || limit,
    };
  } catch (error) {
    console.error('Error fetching sales:', error);
    throw new Error(
      error instanceof Error ? error.message : 'Error al obtener las ventas'
    );
  }
}
