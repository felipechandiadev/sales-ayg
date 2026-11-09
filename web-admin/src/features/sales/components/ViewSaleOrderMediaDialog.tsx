'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import { X, FileImage, FileText, Download } from 'lucide-react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import type { AttachedMedia } from '../types/sales.types';
import { logger } from '@/shared/utils/logger';

interface ViewSaleOrderMediaDialogProps {
  isOpen: boolean;
  onClose: () => void;
  media: AttachedMedia[];
  documentNumber: string;
}

export function ViewSaleOrderMediaDialog({
  isOpen,
  onClose,
  media,
  documentNumber,
}: ViewSaleOrderMediaDialogProps) {
  const { data: session } = useSession();
  const [selectedMedia, setSelectedMedia] = useState<AttachedMedia | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  if (!media || media.length === 0) {
    return null;
  }

  const isImage = (mimeType?: string) => mimeType?.startsWith('image/');
  const isPdf = (mimeType?: string) => mimeType === 'application/pdf';

  const handlePreview = (item: AttachedMedia) => {
    setSelectedMedia(item);
    setPreviewError(null);
  };

  const handleDownload = async (item: AttachedMedia) => {
    if (!item.id) {
      setPreviewError('No ID disponible para descargar');
      return;
    }

    // Get access token from session
    const accessToken = (session?.user as any)?.accessToken;
    if (!accessToken) {
      console.error('[ViewSaleOrderMediaDialog] ❌ No access token in session');
      setPreviewError('No estás autenticado. Por favor inicia sesión nuevamente.');
      return;
    }

    try {
      // Use the backend download endpoint for secure file serving
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';
      const downloadUrl = `${backendUrl}/media/download/${item.id}`;

      logger.debug('[ViewSaleOrderMediaDialog] ⬇️ Downloading file:', {
        id: item.id,
        fileName: item.fileName,
        url: downloadUrl,
        hasToken: !!accessToken,
      });

      // Fetch the file info (which includes the download URL)
      let response;
      try {
        response = await fetch(downloadUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json, application/octet-stream',
            'Authorization': `Bearer ${accessToken}`,
          },
          credentials: 'include', // Include JWT token from cookies
        });
      } catch (fetchErr) {
        console.error('[ViewSaleOrderMediaDialog] ❌ Fetch failed:', fetchErr);
        throw new Error(`No se pudo conectar al servidor: ${fetchErr instanceof Error ? fetchErr.message : String(fetchErr)}`);
      }

      logger.debug('[ViewSaleOrderMediaDialog] 📡 Download response:', {
        status: response.status,
        statusText: response.statusText,
        contentType: response.headers.get('content-type'),
        contentLength: response.headers.get('content-length'),
      });

      // Handle non-OK responses
      if (!response.ok) {
        let errorDetails = `HTTP ${response.status}`;
        try {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const errorData = await response.json();
            errorDetails = errorData.message || JSON.stringify(errorData);
          } else {
            const errorText = await response.text();
            errorDetails = errorText || response.statusText;
          }
        } catch (parseErr) {
          console.warn('[ViewSaleOrderMediaDialog] Could not parse error response:', parseErr);
          errorDetails = response.statusText || 'Error desconocido';
        }

        console.error('[ViewSaleOrderMediaDialog] ❌ Download failed:', {
          status: response.status,
          statusText: response.statusText,
          error: errorDetails,
        });

        // Map common HTTP errors to user-friendly messages
        const errorMessageMap: Record<number, string> = {
          401: 'No estás autenticado. Por favor inicia sesión nuevamente.',
          403: 'No tienes permisos para descargar este archivo.',
          404: 'El archivo no existe.',
          500: 'Error en el servidor. Intenta más tarde.',
        };

        const userMessage = errorMessageMap[response.status] || `Error al descargar: ${errorDetails}`;
        throw new Error(userMessage);
      }

      // Check if response is JSON (metadata) or binary (file content)
      const contentType = response.headers.get('content-type') || '';
      
      // Response is always binary - download directly
      logger.debug('[ViewSaleOrderMediaDialog] 💾 Downloading file:', {
        fileName: item.fileName,
        contentType,
        size: response.headers.get('content-length'),
      });
      
      try {
        const blob = await response.blob();
        logger.debug('[ViewSaleOrderMediaDialog] 📦 Blob created:', { size: blob.size, type: blob.type });
        
        // Create download link for the blob
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = item.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
        
        logger.debug('[ViewSaleOrderMediaDialog] ✅ File downloaded successfully');
      } catch (blobErr) {
        console.error('[ViewSaleOrderMediaDialog] ❌ Failed to download blob:', blobErr);
        throw new Error(`Error creando descarga: ${blobErr instanceof Error ? blobErr.message : String(blobErr)}`);
      }
    } catch (error) {
      // Log completo del error para debugging
      console.error('[ViewSaleOrderMediaDialog] ❌ Download error caught:', error);
      console.error('[ViewSaleOrderMediaDialog] ❌ Error type:', typeof error);
      console.error('[ViewSaleOrderMediaDialog] ❌ Is Error instance:', error instanceof Error);
      console.error('[ViewSaleOrderMediaDialog] ❌ Error keys:', error ? Object.keys(error) : 'null');
      
      let errorMessage = 'Error desconocido al descargar el archivo';
      
      if (error instanceof Error) {
        errorMessage = error.message;
        console.error('[ViewSaleOrderMediaDialog] ❌ Error message:', error.message);
        console.error('[ViewSaleOrderMediaDialog] ❌ Error stack:', error.stack);
      } else if (error && typeof error === 'object') {
        // Error es un objeto pero no es instancia de Error
        errorMessage = JSON.stringify(error);
        console.error('[ViewSaleOrderMediaDialog] ❌ Error object:', error);
      } else {
        errorMessage = String(error || 'Error desconocido');
        console.error('[ViewSaleOrderMediaDialog] ❌ Error as string:', errorMessage);
      }
      
      setPreviewError(errorMessage);
    }
  };

  const handleClosePreview = () => {
    setSelectedMedia(null);
    setPreviewError(null);
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={`Archivos Adjuntos - ${documentNumber}`}
      size="custom"
      maxWidth="900px"
      maxHeight="85vh"
    >
      <div className="space-y-4 p-4">
        {/* No media state */}
        {(!media || media.length === 0) && (
          <div className="text-center py-8">
            <p className="text-neutral-600">No hay archivos adjuntos</p>
          </div>
        )}

        {/* Media list - left side / Preview - right side */}
        <div className="grid grid-cols-3 gap-4 h-[600px]">
          {/* Left: Media list */}
          <div className="col-span-1 border border-neutral-200 rounded-lg overflow-y-auto bg-neutral-50">
            <div className="divide-y">
              {media.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handlePreview(item)}
                  className={`w-full p-3 text-left transition-colors hover:bg-neutral-100 ${
                    selectedMedia?.id === item.id ? 'bg-blue-50 border-l-4 border-blue-600' : ''
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {isImage(item.mimeType) ? (
                      <FileImage size={16} className="text-blue-600 mt-1 flex-shrink-0" />
                    ) : isPdf(item.mimeType) ? (
                      <FileText size={16} className="text-red-600 mt-1 flex-shrink-0" />
                    ) : (
                      <FileText size={16} className="text-neutral-600 mt-1 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        {item.fileName}
                      </p>
                      {item.fileSize && (
                        <p className="text-xs text-muted">
                          {(item.fileSize / 1024 / 1024).toFixed(2)} MB
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Preview area */}
          <div className="col-span-2 border border-neutral-200 rounded-lg bg-white flex flex-col">
            {selectedMedia ? (
              <>
                {/* File info header */}
                <div className="p-3 border-b border-neutral-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isImage(selectedMedia.mimeType) ? (
                      <FileImage size={20} className="text-blue-600" />
                    ) : isPdf(selectedMedia.mimeType) ? (
                      <FileText size={20} className="text-red-600" />
                    ) : (
                      <FileText size={20} className="text-neutral-600" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {selectedMedia.fileName}
                      </p>
                      {selectedMedia.fileSize && (
                        <p className="text-xs text-muted">
                          {(selectedMedia.fileSize / 1024 / 1024).toFixed(2)} MB
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={handleClosePreview}
                    className="p-1 hover:bg-neutral-100 rounded-lg transition-colors"
                  >
                    <X size={16} className="text-muted" />
                  </button>
                </div>

                {/* Preview content */}
                <div className="flex-1 overflow-auto bg-neutral-50 p-4 flex items-center justify-center">
                  {previewError ? (
                    <Alert variant="error">{previewError}</Alert>
                  ) : isImage(selectedMedia.mimeType) ? (
                    <img
                      src={selectedMedia.fileUrl}
                      alt={selectedMedia.fileName}
                      className="max-w-full max-h-full object-contain rounded-lg"
                      onError={() => setPreviewError('Error al cargar la imagen')}
                    />
                  ) : isPdf(selectedMedia.mimeType) ? (
                    <embed
                      src={selectedMedia.fileUrl}
                      type="application/pdf"
                      width="100%"
                      height="100%"
                      onError={() => setPreviewError('Error al cargar el PDF')}
                    />
                  ) : (
                    <div className="text-center space-y-3">
                      <FileText size={48} className="text-neutral-600 mx-auto" />
                      <p className="text-sm text-neutral-600">
                        Tipo de archivo no soportado para previsualizar
                      </p>
                    </div>
                  )}
                </div>

                {/* Download button */}
                <div className="p-3 border-t border-neutral-200 flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleDownload(selectedMedia)}
                  >
                    <Download size={16} />
                    Descargar
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-neutral-500">
                <p className="text-sm">Selecciona un archivo para previsualizar</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
