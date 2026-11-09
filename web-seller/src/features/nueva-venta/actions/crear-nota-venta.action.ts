'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { logger } from '@/shared/utils/logger';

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
  mediaFiles?: File[];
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
  payload: CreateNotaVentaPayload,
  mediaIds: string[] = []
): Promise<NotaVentaResponse> {
  const session = await getServerSession(authOptions);

  logger.debug('[createNotaVentaAction] Session check:', {
    hasSession: !!session,
    hasUser: !!session?.user,
    userId: session?.user?.id,
    hasAccessToken: !!(session?.user as any)?.accessToken,
    accessTokenLength: String(((session?.user as any)?.accessToken || '')).length,
    accessTokenPreview: ((session?.user as any)?.accessToken || '').substring(0, 50),
  });

  if (!session?.user?.id || !(session.user as any)?.accessToken) {
    console.error('[createNotaVentaAction] Auth error:', {
      sessionExists: !!session,
      userExists: !!session?.user,
      userId: session?.user?.id,
      accessTokenExists: !!(session?.user as any)?.accessToken,
    });
    throw new Error('Usuario no autenticado o token no disponible');
  }

  const { customerId, productos, notas } = payload;

  // Log raw input for debugging
  logger.debug('[createNotaVentaAction] Raw input:', {
    customerId: customerId || 'UNDEFINED/NULL',
    productosCount: productos?.length || 0,
    mediaIdsCount: mediaIds.length,
  });

  // Validar customerId is a valid UUID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!customerId || !uuidRegex.test(customerId)) {
    const error = `Cliente inválido o no seleccionado (recibido: ${customerId || 'null'})`;
    console.error('[createNotaVentaAction] ' + error);
    throw new Error(error);
  }

  // Validar que haya al menos un producto
  if (!productos || productos.length === 0) {
    throw new Error('Debes agregar al menos un producto');
  }

  // Validar que cada producto tenga cantidad y precio válidos
  for (const item of productos) {
    if (!item.cantidad || item.cantidad <= 0) {
      throw new Error(`Producto ${item.productName}: cantidad debe ser mayor a 0`);
    }
    if (!item.precioUnitario || item.precioUnitario <= 0) {
      throw new Error(`Producto ${item.productName}: precio debe ser mayor a 0`);
    }
  }

  // Calcular montos
  const netAmount = productos.reduce((sum, item) => {
    const itemTotal = item.cantidad * item.precioUnitario;
    return sum + itemTotal;
  }, 0);

  // Validar que el monto neto sea válido
  if (netAmount < 0.01) {
    throw new Error('El monto total debe ser mayor o igual a $0.01');
  }

  const taxAmount = Math.round(netAmount * VAT_RATE);
  const totalAmount = netAmount + taxAmount;

  // Round total amount to 2 decimal places for money
  const roundedTotalAmount = Math.round(totalAmount * 100) / 100;

  // Final validation before sending to backend
  if (isNaN(roundedTotalAmount) || roundedTotalAmount < 0.01) {
    console.error('[createNotaVentaAction] Invalid total amount:', {
      netAmount,
      taxAmount,
      totalAmount,
      roundedTotalAmount,
      isNaN: isNaN(roundedTotalAmount),
    });
    throw new Error(
      `Monto total inválido: $${roundedTotalAmount}. Verifica que los productos tengan precios válidos.`
    );
  }

  logger.debug('[createNotaVentaAction] Calculated amounts:', {
    netAmount,
    taxAmount,
    totalAmount,
    roundedTotalAmount,
    mediaIds: mediaIds.length,
  });

  const backendUrl = process.env.BACKEND_API_URL;
  if (!backendUrl) {
    throw new Error('BACKEND_API_URL no está configurado');
  }

  logger.debug('[createNotaVentaAction] Creating note with:', {
    customerId,
    userId: session.user.id,
    netAmount,
    taxAmount,
    totalAmount: roundedTotalAmount,
    itemsCount: productos.length,
    mediaIdsCount: mediaIds.length,
  });

  try {
    // Build sale order data WITH mediaIds (received from client-side upload)
    const saleOrderData = {
      customerId,
      userId: session.user.id,
      amount: roundedTotalAmount,
      mediaIds: mediaIds.length > 0 ? mediaIds : undefined,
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
    };

    logger.debug('[createNotaVentaAction] About to send to backend:', {
      ...saleOrderData,
      mediaIds: saleOrderData.mediaIds?.length || 0,
    });

    // Create sale order with JSON (no FormData)
    const authHeader = `Bearer ${(session.user as any).accessToken}`;
    logger.debug('[createNotaVentaAction] Sending request:', {
      url: `${backendUrl}/transactions/sale-order`,
      authHeaderLength: authHeader.length,
      authHeaderPreview: authHeader.substring(0, 50),
    });

    const response = await fetch(`${backendUrl}/transactions/sale-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(saleOrderData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[createNotaVentaAction] Backend error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
        sentData: {
          customerId,
          amount: roundedTotalAmount,
          itemsCount: productos.length,
          mediaIds: mediaIds.length,
        },
      });
      throw new Error(
        errorData?.message || `Error al crear nota de venta (${response.status}): ${JSON.stringify(errorData)}`
      );
    }

    const result = await response.json();
    logger.debug('[createNotaVentaAction] Successfully created:', result.data?.id, {
      withMedia: mediaIds.length > 0,
    });

    return result.data;
  } catch (error) {
    console.error('[createNotaVentaAction] Fatal error:', error);
    throw error instanceof Error
      ? error
      : new Error('Error desconocido al crear nota de venta');
  }
}
