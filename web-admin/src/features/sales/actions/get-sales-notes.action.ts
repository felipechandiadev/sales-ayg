'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { SaleNote } from '../types/sales.types';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

/**
 * Obtener lista de notas de venta (SALE_ORDER)
 */
export async function getSalesNotes(): Promise<SaleNote[]> {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !(session.user as any)?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const response = await fetch(`${API_URL}/transactions/sale-orders`, {
      headers: {
        Authorization: `Bearer ${(session.user as any).accessToken}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 300 },
    });

    console.log('[getSalesNotes] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getSalesNotes] Error response:', errorText);
      throw new Error(`Error al cargar notas de venta: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    
    // Helper to extract customer name
    const getCustomerName = (tx: any): string => {
      if (tx.customer?.person?.firstName) {
        const first = tx.customer.person.firstName || '';
        const last = tx.customer.person.lastName || '';
        return `${first} ${last}`.trim();
      }
      if (tx.customer?.person?.businessName) {
        return tx.customer.person.businessName;
      }
      return 'N/A';
    };

    // Transform backend response to SaleNote
    return (data.data || []).map((tx: any) => ({
      id: tx.id,
      documentNumber: tx.documentNumber,
      customerName: getCustomerName(tx),
      total: Number(tx.amount),
      status: tx.status,
      createdAt: tx.createdAt,
    }));
  } catch (error) {
    console.error('[getSalesNotes] Error:', error);
    throw error;
  }
}
