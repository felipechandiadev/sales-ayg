'use server';

import { BACKEND_API_URL } from '@/lib/config';

interface NotaVentaDetalle {
  id: string;
  documentNumber: string;
  customer: {
    id: string;
    person: {
      firstName: string;
      lastName: string;
      businessName?: string;
      email?: string;
      phone?: string;
    };
  };
  items: Array<{
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  metadata?: {
    items?: any[];
    netAmount?: number;
    taxAmount?: number;
    notes?: string;
  };
  amount: number;
  createdAt: string;
}

export async function getNotaVentaDetalles(
  notaVentaId: string,
  token: string
): Promise<NotaVentaDetalle> {
  const response = await fetch(
    `${BACKEND_API_URL}/transactions/${notaVentaId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch nota de venta: ${response.statusText}`);
  }

  const result = await response.json();
  return result.data;
}
