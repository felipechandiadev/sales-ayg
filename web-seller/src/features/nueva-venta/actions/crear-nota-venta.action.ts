'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';

const VAT_RATE = 0.19; // IVA 19%

interface CreateNotaVentaPayload {
  customerId: string;
  productos: Array<{
    productoId: string;
    productName: string;
    cantidad: number;
    precioUnitario: number;
  }>;
  notas?: string;
}

interface NotaVentaResponse {
  id: string;
  documentNumber: string;
  amount: number;
  customerId: string;
  metadata: {
    items: CreateNotaVentaPayload['productos'];
    netAmount: number;
    taxAmount: number;
    notes?: string;
  };
  createdAt: string;
}

export async function createNotaVentaAction(
  payload: CreateNotaVentaPayload
): Promise<NotaVentaResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.accessToken) {
    throw new Error('Usuario no autenticado');
  }

  const { customerId, productos, notas } = payload;

  // Validar que haya al menos un producto
  if (!productos || productos.length === 0) {
    throw new Error('Debes agregar al menos un producto');
  }

  // Calcular montos
  const netAmount = productos.reduce((sum, item) => {
    const itemTotal = item.cantidad * item.precioUnitario;
    return sum + itemTotal;
  }, 0);

  const taxAmount = Math.round(netAmount * VAT_RATE);
  const totalAmount = netAmount + taxAmount;

  const backendUrl = process.env.BACKEND_API_URL;
  if (!backendUrl) {
    throw new Error('BACKEND_API_URL no está configurado');
  }

  console.log('[createNotaVentaAction] Creating note with:', {
    customerId,
    userId: session.user.id,
    netAmount,
    taxAmount,
    totalAmount,
    itemsCount: productos.length,
  });

  try {
    const response = await fetch(`${backendUrl}/transactions/sale-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      body: JSON.stringify({
        customerId,
        userId: session.user.id,
        amount: totalAmount,
        metadata: {
          items: productos.map(p => ({
            productId: p.productoId,
            productName: p.productName,
            quantity: p.cantidad,
            unitPrice: p.precioUnitario,
            total: p.cantidad * p.precioUnitario,
          })),
          netAmount,
          taxAmount,
          notes: notas || undefined,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[createNotaVentaAction] Backend error:', {
        status: response.status,
        error: errorData,
      });
      throw new Error(
        errorData?.message || `Error al crear nota de venta (${response.status})`
      );
    }

    const result = await response.json();
    console.log('[createNotaVentaAction] Successfully created:', result.data?.id);

    return result.data;
  } catch (error) {
    console.error('[createNotaVentaAction] Fatal error:', error);
    throw error instanceof Error
      ? error
      : new Error('Error desconocido al crear nota de venta');
  }
}
