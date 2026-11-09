'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { getBackendApiUrl } from '@/lib/config';
import { logger } from '@/shared/utils/logger';

interface NotaVentaData {
  id: string;
  documentNumber: string;
  customer: {
    person: {
      firstName: string;
      lastName: string;
      businessName?: string;
      email?: string;
      phone?: string;
    };
  };
  metadata?: {
    items?: Array<{
      productName: string;
      cantidad: number;
      precioUnitario: number;
    }>;
    netAmount?: number;
    taxAmount?: number;
    notes?: string;
  };
  amount: number;
  createdAt: string;
}

export function useGenerateNotaVentaPDF() {
  const { data: session } = useSession();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Obtiene el PDF desde el backend como blob
   */
  const getPDFBlob = async (transactionId: string): Promise<Blob | null> => {
    try {
      const backendUrl = getBackendApiUrl();
      const token = session?.user?.accessToken;
      if (!token) throw new Error('No autenticado');
      const response = await fetch(`${backendUrl}/transactions/${transactionId}/pdf`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error(`Error generando PDF: ${response.statusText}`);
      }

      return await response.blob();
    } catch (err) {
      console.error('Error getting PDF blob:', err);
      return null;
    }
  };

  /**
   * Descarga el PDF directamente al dispositivo
   */
  const downloadPDF = async (transactionId: string, documentNumber: string) => {
    setIsGenerating(true);
    setError(null);

    try {
      const blob = await getPDFBlob(transactionId);

      if (!blob) {
        throw new Error('No se pudo obtener el PDF');
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Nota-Venta-${documentNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setIsGenerating(false);
      return url;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error descargando PDF';
      setError(errorMessage);
      console.error('PDF download error:', err);
      setIsGenerating(false);
      return null;
    }
  };

  /**
   * Comparte el PDF usando Web Share API Level 2
   * Con fallback a WhatsApp Web y portapapeles
   */
  const sharePDF = async (
    transactionId: string,
    documentNumber: string,
    notaVentaData: NotaVentaData
  ) => {
    setIsGenerating(true);
    setError(null);

    try {
      const backendUrl = getBackendApiUrl();
      const pdfUrl = `${backendUrl}/transactions/${transactionId}/pdf`;

      // Construir datos para compartir
      const customerName =
        notaVentaData.customer.person.businessName ||
        `${notaVentaData.customer.person.firstName} ${notaVentaData.customer.person.lastName}`;

      const totalFormatted = notaVentaData.amount.toLocaleString('es-CL', {
        style: 'currency',
        currency: 'CLP',
      });

      const shareTitle = `Nota de Venta #${documentNumber}`;
      const shareText = `Nota de Venta\n\n📋 Documento: #${documentNumber}\n👤 Cliente: ${customerName}\n💰 Total: ${totalFormatted}\n\n📥 Descargar PDF:\n${pdfUrl}`;

      // ✅ ESTRATEGIA 1: Web Share API Level 2 (con archivos)
      if (navigator.share && typeof navigator.canShare === 'function') {
        try {
          const blob = await getPDFBlob(transactionId);

          if (blob) {
            const file = new File([blob], `Nota-Venta-${documentNumber}.pdf`, {
              type: 'application/pdf',
            });

            // Verificar si el dispositivo puede compartir archivos
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: shareTitle,
                text: `Comparto contigo esta ${shareText}`,
                files: [file],
              });

              setIsGenerating(false);
              return;
            }
          }
        } catch (err) {
          // Si canShare falla o es cancelado por usuario, continuar con fallback
          logger.debug('Web Share API Level 2 no disponible o cancelado:', err);
        }
      }

      // ✅ ESTRATEGIA 2: Web Share API Level 1 (solo link)
      if (navigator.share) {
        try {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: pdfUrl,
          });

          setIsGenerating(false);
          return;
        } catch (err) {
          logger.debug('Web Share API Level 1 no disponible o cancelado:', err);
        }
      }

      // ✅ ESTRATEGIA 3: Fallback a WhatsApp Web
      const whatsappMessage = encodeURIComponent(shareText);
      const whatsappUrl = `https://wa.me/?text=${whatsappMessage}`;

      // Abrir WhatsApp en nueva ventana
      const isDesktop =
        !/Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        );

      if (isDesktop) {
        window.open(whatsappUrl, '_blank');
      } else {
        // En móvil, intentar abrir la app de WhatsApp
        window.location.href = whatsappUrl;
      }

      // ✅ ESTRATEGIA 4: Fallback a copiar al portapapeles
      await navigator.clipboard.writeText(pdfUrl);

      alert(
        `✅ Enlace copiado al portapapeles\n\n📱 Se abrirá WhatsApp para compartir.\n\nO pega el enlace manualmente en:\n• WhatsApp\n• Email\n• Mensajería\n\nEnlace: ${pdfUrl}`
      );

      setIsGenerating(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error compartiendo PDF';
      setError(errorMessage);
      console.error('PDF share error:', err);
      setIsGenerating(false);
    }
  };

  return {
    downloadPDF,
    sharePDF,
    isGenerating,
    error,
  };
}
