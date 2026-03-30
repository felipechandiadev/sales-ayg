'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';

export async function convertSaleNoteToSaleAction(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: 'No autenticado' };
    }

    const token = (session.user as any)?.accessToken;
    if (!token) {
      return { success: false, error: 'Token no disponible' };
    }

    const saleNoteId = formData.get('saleNoteId') as string;
    const folioNumber = formData.get('folioNumber') as string;
    const invoiceFile = formData.get('invoiceFile') as File;

    if (!saleNoteId || !folioNumber || !invoiceFile) {
      return { success: false, error: 'Faltan datos requeridos' };
    }

    const backendUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

    // Step 1: Upload invoice file to backend/media endpoint
    const uploadFormData = new FormData();
    uploadFormData.append('file', invoiceFile);
    uploadFormData.append('entityType', 'sale');
    uploadFormData.append('entityId', saleNoteId);
    uploadFormData.append('metadata', JSON.stringify({ 
      folioNumber,
      documentType: 'invoice'
    }));

    const uploadRes = await fetch(`${backendUrl}/media/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: uploadFormData,
    });

    if (!uploadRes.ok) {
      const error = await uploadRes.json().catch(() => ({ message: 'Error al subir archivo' }));
      return { success: false, error: error.message || 'Error al subir la factura' };
    }

    const uploadData = await uploadRes.json();
    const invoiceFileId = uploadData.data?.id || uploadData.id;

    // Step 2: Convert sale-order to sale via backend
    const convertRes = await fetch(`${backendUrl}/transactions/quotations/${saleNoteId}/convert-to-sale`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        folioNumber,
        invoiceFileId,
        metadata: {
          invoiceFile: invoiceFile.name,
          convertedAt: new Date().toISOString(),
        }
      }),
    });

    if (!convertRes.ok) {
      const error = await convertRes.json().catch(() => ({ message: 'Error al convertir nota' }));
      return { success: false, error: error.message || 'Error al convertir la nota de venta' };
    }

    const convertData = await convertRes.json();
    return { 
      success: true, 
      data: convertData,
      message: 'Nota de venta convertida a venta confirmada exitosamente'
    };

  } catch (error) {
    console.error('Error in convertSaleNoteToSaleAction:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido'
    };
  }
}
