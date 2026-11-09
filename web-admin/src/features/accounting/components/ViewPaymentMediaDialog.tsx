'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { FileImage, FileText, Download } from 'lucide-react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import type { AttachedMedia } from '../types/accounting.types';
import { fetchMediaObjectUrl } from '@/shared/utils/media-blob';
import { logger } from '@/shared/utils/logger';

interface ViewPaymentMediaDialogProps {
  isOpen: boolean;
  onClose: () => void;
  media: AttachedMedia[];
  documentNumber: string;
}

export function ViewPaymentMediaDialog({
  isOpen,
  onClose,
  media,
  documentNumber,
}: ViewPaymentMediaDialogProps) {
  const { data: session } = useSession();
  const [selectedMedia, setSelectedMedia] = useState<AttachedMedia | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  // Preview is keyed by media id, so a stale URL is never shown for another file.
  const [preview, setPreview] = useState<{ id: string; url: string } | null>(null);
  const previewToken = (session?.user as { accessToken?: string } | undefined)?.accessToken;
  const previewSrc = selectedMedia?.id && preview?.id === selectedMedia.id ? preview.url : null;

  // Load the selected file with the session token; revoke the object URL on change/unmount.
  useEffect(() => {
    if (!selectedMedia?.id || !previewToken) return;
    const id = selectedMedia.id;
    let objectUrl: string | null = null;
    let cancelled = false;
    fetchMediaObjectUrl(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020'}/media/download/${id}`,
      previewToken,
    )
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setPreview({ id, url });
      })
      .catch(() => {
        if (!cancelled) setPreviewError('No se pudo cargar la vista previa');
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedMedia, previewToken]);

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
      console.error('[ViewPaymentMediaDialog] ❌ No access token in session');
      setPreviewError('No estás autenticado. Por favor inicia sesión nuevamente.');
      return;
    }

    try {
      logger.debug('[ViewPaymentMediaDialog] ⬇️ Downloading file:', {
        id: item.id,
        fileName: item.fileName,
        url: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020'}/media/download/${item.id}`,
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020'}/media/download/${item.id}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      logger.debug('[ViewPaymentMediaDialog] 📡 Download response:', {
        status: response.status,
        statusText: response.statusText,
        contentType: response.headers.get('content-type'),
        contentLength: response.headers.get('content-length'),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setPreviewError('No estás autenticado. Por favor inicia sesión nuevamente.');
        } else if (response.status === 404) {
          setPreviewError('El archivo no existe o ha sido eliminado.');
        } else {
          setPreviewError(`Error al descargar: ${response.statusText}`);
        }
        console.error('[ViewPaymentMediaDialog] ❌ Download failed:', {
          status: response.status,
          statusText: response.statusText,
        });
        return;
      }

      // Get the blob and create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.fileName || 'archivo';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      logger.debug('[ViewPaymentMediaDialog] ✅ File downloaded successfully');
    } catch (error) {
      console.error('[ViewPaymentMediaDialog] ❌ Download error caught:', error);
      setPreviewError('No se pudo conectar al servidor. Verifica tu conexión a internet.');
    }
  };

  const getFileIcon = (mimeType?: string) => {
    if (isImage(mimeType)) return <FileImage className="w-8 h-8 text-blue-500" />;
    if (isPdf(mimeType)) return <FileText className="w-8 h-8 text-red-500" />;
    return <FileText className="w-8 h-8 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Dialog open={isOpen} onClose={onClose} title={`Documentos adjuntos - ${documentNumber}`}>
      <div className="space-y-4">
        {previewError && (
          <Alert variant="error">{previewError}</Alert>
        )}

        <div className="grid gap-3 max-h-96 overflow-y-auto">
          {media.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                {getFileIcon(item.mimeType)}
                <div>
                  <p className="font-medium text-sm">{item.fileName}</p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(item.size)} • {new Date(item.uploadedAt).toLocaleDateString('es-CL')}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {(isImage(item.mimeType) || isPdf(item.mimeType)) && (
                  <Button
                    variant="outlinedSecondary"
                    size="sm"
                    onClick={() => handlePreview(item)}
                  >
                    Ver
                  </Button>
                )}
                <Button
                  variant="outlinedSecondary"
                  size="sm"
                  onClick={() => handleDownload(item)}
                >
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-4 h-4" />
                    Descargar
                  </span>
                </Button>
              </div>
            </div>
          ))}
        </div>

        {selectedMedia && (
          <div className="mt-4 p-4 border border-gray-200 rounded-lg">
            <h4 className="font-medium mb-2">Vista previa: {selectedMedia.fileName}</h4>
            {!previewSrc ? (
              <p className="text-gray-500">Cargando vista previa…</p>
            ) : isImage(selectedMedia.mimeType) ? (
              <img
                src={previewSrc}
                alt={selectedMedia.fileName}
                className="max-w-full max-h-64 object-contain"
                onError={() => setPreviewError('Error al cargar la imagen')}
              />
            ) : isPdf(selectedMedia.mimeType) ? (
              <iframe
                src={previewSrc}
                className="w-full h-64 border"
                title={selectedMedia.fileName}
              />
            ) : (
              <p className="text-gray-500">Vista previa no disponible para este tipo de archivo</p>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}