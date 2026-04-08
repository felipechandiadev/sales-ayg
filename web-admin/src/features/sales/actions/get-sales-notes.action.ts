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
      next: { revalidate: 10 }, // Reduce cache time to 10 seconds
      cache: 'no-store', // No server-side caching
    });

    console.log('[getSalesNotes] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getSalesNotes] Error response:', errorText);
      throw new Error(`Error al cargar notas de venta: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    console.log('[getSalesNotes] Response received:', data);
    
    // Helper to extract customer name
    const getCustomerName = (tx: any): string => {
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
    const notes = (data.data || []).map((tx: any) => {
      console.log('[getSalesNotes] Processing transaction:', { 
        id: tx.id, 
        customerName: tx.customerName,
        sellerName: tx.sellerName,
        itemsCount: tx.itemsCount,
        mediaCount: tx.mediaCount,
      });
      return {
        id: tx.id,
        documentNumber: tx.documentNumber,
        customerName: getCustomerName(tx),
        sellerName: tx.sellerName || '-', // Add seller name from backend
        total: Number(tx.amount),
        amount: Number(tx.amount),
        status: tx.status,
        createdAt: tx.createdAt,
        itemsCount: tx.itemsCount || 0,
        netAmount: tx.netAmount || 0,
        taxAmount: tx.taxAmount || 0,
        metadata: tx.metadata,
        customer: tx.customer,
        seller: tx.seller, // Add seller object
        attachedMedia: tx.attachedMedia || [],
        mediaCount: tx.mediaCount || 0,
      };
    });

    console.log('[getSalesNotes] Final notes:', notes);
    return notes;
  } catch (error) {
    console.error('[getSalesNotes] Error:', error);
    throw error;
  }
}
