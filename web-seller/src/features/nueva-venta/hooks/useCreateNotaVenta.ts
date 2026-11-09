'use client';

import { useMutation } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { createNotaVentaAction } from '../actions/crear-nota-venta.action';
import { logger } from '@/shared/utils/logger';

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
}

interface MediaUploadResponse {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  fileUrl: string;
}

export function useCreateNotaVenta() {
  const { data: session } = useSession();

  return useMutation({
    mutationFn: async (payload: CreateNotaVentaPayload) => {
      if (!session?.user?.id) {
        throw new Error('Usuario no autenticado');
      }

      if (!session?.user?.accessToken) {
        throw new Error('No access token found');
      }

      const backendUrl = process.env.NEXT_PUBLIC_API_URL || process.env.BACKEND_API_URL;
      if (!backendUrl) {
        throw new Error('BACKEND_API_URL not configured');
      }

      logger.debug('[useCreateNotaVenta] Creating nota venta for:', payload.customerId);

      // Step 0: Verify backend is accessible
      try {
        const healthCheck = await fetch(`${backendUrl}/media/health`);
        if (!healthCheck.ok) {
          throw new Error(`Backend health check failed: ${healthCheck.status}`);
        }
        logger.debug('[useCreateNotaVenta] Backend is accessible ✓');
      } catch (error) {
        console.error('[useCreateNotaVenta] Backend is NOT accessible:', error);
        throw new Error(`Cannot reach backend at ${backendUrl}. Make sure backend server is running.`);
      }

      // Step 1: Upload media files client-side if present
      let mediaIds: string[] = [];
      if (payload.mediaFiles && payload.mediaFiles.length > 0) {
        logger.debug('[useCreateNotaVenta] Uploading', payload.mediaFiles.length, 'files client-side...');

        try {
          const uploadPromises = payload.mediaFiles.map(async (file) => {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('entityType', 'sale-order');
            formData.append('entityId', payload.customerId); // Temporary; will be updated after sale order creation

            logger.debug('[useCreateNotaVenta] Uploading:', {
              file: file.name,
              size: file.size,
              type: file.type,
              url: `${backendUrl}/media/upload`,
            });

            const uploadResponse = await fetch(`${backendUrl}/media/upload`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${session.user.accessToken}`,
                // Don't set Content-Type; browser will set it with boundary for FormData
              },
              body: formData,
            });

            logger.debug('[useCreateNotaVenta] Upload response:', {
              status: uploadResponse.status,
              statusText: uploadResponse.statusText,
              contentType: uploadResponse.headers.get('content-type'),
            });

            if (!uploadResponse.ok) {
              let errorMessage = '';
              try {
                const errorData = await uploadResponse.clone().json();
                errorMessage = JSON.stringify(errorData);
              } catch {
                try {
                  errorMessage = await uploadResponse.text();
                } catch {
                  errorMessage = uploadResponse.statusText;
                }
              }

              console.error('[useCreateNotaVenta] Upload failed:', {
                file: file.name,
                status: uploadResponse.status,
                statusText: uploadResponse.statusText,
                error: errorMessage || '(sin mensaje de error)',
              });
              throw new Error(`Failed to upload ${file.name}: ${uploadResponse.status} ${uploadResponse.statusText} - ${errorMessage}`);
            }

            try {
              const uploadedMedia = (await uploadResponse.json()) as MediaUploadResponse;
              logger.debug('[useCreateNotaVenta] File uploaded successfully:', {
                file: file.name,
                mediaId: uploadedMedia.id,
              });
              return uploadedMedia.id;
            } catch (parseError) {
              console.error('[useCreateNotaVenta] Failed to parse upload response:', {
                error: parseError,
                response: await uploadResponse.clone().text(),
              });
              throw new Error(`Invalid response from upload: ${parseError}`);
            }
          });

          mediaIds = await Promise.all(uploadPromises);
          logger.debug('[useCreateNotaVenta] All files uploaded successfully:', mediaIds.length, 'files');
        } catch (error) {
          console.error('[useCreateNotaVenta] Media upload error:', error);
          throw error instanceof Error 
            ? error 
            : new Error('Error uploading files');
        }
      }

      // Step 2: Call server action WITHOUT mediaFiles, pass mediaIds instead
      const result = await createNotaVentaAction({
        ...payload,
        mediaFiles: undefined, // Don't send File objects to server action
      }, mediaIds);

      logger.debug('[useCreateNotaVenta] Success:', result.documentNumber);
      return result as NotaVentaResponse;
    },
  });
}
