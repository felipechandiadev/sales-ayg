import type { RawTransaction } from '@/features/sales/types/sales.types';
'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { SaleNote } from '../types/sales.types';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';

const API_URL = SERVER_API_URL;

export interface GetSalesNotesResponse {
  data: SaleNote[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Obtener lista de notas de venta (SALE_ORDER) con paginación y ordenamiento
 */
export async function getSalesNotes(
  page = 1,
  limit = 25,
  sortField?: string,
  sort?: 'asc' | 'desc',
  search?: string,
  filters?: string,
  filtration?: string,
): Promise<GetSalesNotesResponse> {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const url = new URL(`${API_URL}/transactions/sale-orders`);
    url.searchParams.set('page', String(page));
    url.searchParams.set('limit', String(limit));
    if (sortField) url.searchParams.set('sortField', sortField);
    if (sort) url.searchParams.set('sort', sort);
    if (search) url.searchParams.set('search', search);
    if (filters) url.searchParams.set('filters', filters);
    if (filtration) url.searchParams.set('filtration', filtration);

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 10 },
      cache: 'no-store',
    });

    logger.debug('[getSalesNotes] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getSalesNotes] Error response:', errorText);
      throw new Error(`Error al cargar notas de venta: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    logger.debug('[getSalesNotes] Response received:', { 
      total: data.total, 
      page: data.page, 
      limit: data.limit,
      count: data.data?.length
    });
    
    // Helper to extract customer name
    const getCustomerName = (tx: RawTransaction): string => {
      if (tx.customerName) {
        return tx.customerName;
      }
      if (tx.customer?.person?.businessName) {
        return tx.customer.person.businessName;
      }
      if (tx.customer?.person?.firstName || tx.customer?.person?.lastName) {
        const first = tx.customer.person.firstName || '';
        const last = tx.customer.person.lastName || '';
        return `${first} ${last}`.trim();
      }
      return 'N/A';
    };

    // Transform backend response to SaleNote
    const notes = (data.data || []).map((tx: RawTransaction) => {
      return {
        id: tx.id,
        documentNumber: tx.documentNumber,
        customerName: getCustomerName(tx),
        sellerName: tx.sellerName || '-',
        total: Number(tx.amount),
        amount: Number(tx.amount),
        status: tx.status,
        createdAt: tx.createdAt,
        itemsCount: tx.itemsCount || 0,
        netAmount: tx.netAmount || 0,
        taxAmount: tx.taxAmount || 0,
        metadata: tx.metadata,
        customer: tx.customer,
        seller: tx.seller,
        attachedMedia: tx.attachedMedia || [],
        mediaCount: tx.mediaCount || 0,
      };
    });

    logger.debug('[getSalesNotes] Final notes count:', notes.length);
    
    return {
      data: notes,
      total: data.total || 0,
      page: data.page || 1,
      limit: data.limit || 25,
    };
  } catch (error) {
    console.error('[getSalesNotes] Error:', error);
    throw error;
  }
}
