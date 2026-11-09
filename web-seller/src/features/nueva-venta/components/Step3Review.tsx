'use client';

import React, { useState, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useClientes } from '@/features/clientes/hooks/useClientes';
import { useProductos } from '@/features/productos/hooks/useProductos';
import { useCreateNotaVenta } from '@/features/nueva-venta/hooks/useCreateNotaVenta';
import { VentaWizardState } from '@/app/(main)/nueva-venta/page';
import { ChevronLeft, AlertCircle, Loader2, FileText, Image as ImageIcon } from 'lucide-react';
import { logger } from '@/shared/utils/logger';

interface Step3Props {
  venta: VentaWizardState;
  onNotasChange: (notas: string) => void;
  onSubmit: (notaVentaId: string) => void;
  onPrev: () => void;
}

const VAT_RATE = 0.19; // IVA 19%

export function Step3Review({
  venta,
  onNotasChange,
  onSubmit,
  onPrev,
}: Step3Props) {
  const { data: session } = useSession();
  const { data: clientes } = useClientes();
  const { data: productos } = useProductos();
  const { mutate: createNotaVenta, isPending, error } = useCreateNotaVenta();
  const [localNotas, setLocalNotas] = useState(venta.notas || '');
  const [isLoading, setIsLoading] = useState(false);
  const isSubmittingRef = useRef(false);

  const cliente = clientes.find(c => c.id === venta.clienteId);

  // Calcular totales
  const netAmount = venta.productos.reduce((sum, item) => {
    return sum + item.cantidad * item.precioUnitario;
  }, 0);

  const taxAmount = Math.round(netAmount * VAT_RATE);
  const totalAmount = netAmount + taxAmount;

  // Mapear productos con nombres
  const productosConNombre = venta.productos.map(item => {
    const producto = productos.find(p => p.id === item.productoId);
    return {
      ...item,
      productName: producto?.name || 'Producto desconocido',
      unit: producto?.unit?.name || 'unidad',
    };
  });

  const handleConfirm = useCallback(async () => {
    // Use ref for immediate, synchronous blocking of multiple clicks
    // This prevents race conditions with React state updates
    if (isSubmittingRef.current) {
      logger.debug('[Step3Review] Already submitting, ignoring click');
      return;
    }

    if (!session?.user?.id) {
      console.error('No hay usuario autenticado');
      return;
    }

    // Validate client ID
    if (!venta.clienteId) {
      console.error('No se seleccionó cliente');
      return;
    }

    if (productosConNombre.length === 0) {
      console.error('No hay productos en la nota de venta');
      return;
    }

    // Validate all products have complete data
    for (const item of productosConNombre) {
      if (!item.productName) {
        console.error('Producto sin nombre encontrado:', item);
        return;
      }
      if (item.cantidad <= 0) {
        console.error('Producto con cantidad inválida:', item.productName, item.cantidad);
        return;
      }
      if (item.precioUnitario <= 0) {
        console.error('Producto con precio inválido:', item.productName, item.precioUnitario);
        return;
      }
    }

    // Log what we're about to send
    logger.debug('[Step3Review] handleConfirm - sending:', {
      clienteId: venta.clienteId,
      productosCount: productosConNombre.length,
      mediaCount: venta.mediaFiles?.length || 0,
    });

    // Mark as submitting in ref IMMEDIATELY (synchronous, no re-render delay)
    isSubmittingRef.current = true;
    // Also update UI state for loading indicator
    setIsLoading(true);
    
    onNotasChange(localNotas);

    createNotaVenta(
      {
        customerId: venta.clienteId!,
        productos: productosConNombre.map(item => ({
          productoId: item.productoId,
          productName: item.productName,
          cantidad: item.cantidad,
          precioUnitario: item.precioUnitario,
        })),
        notas: localNotas || undefined,
        mediaFiles: venta.mediaFiles || undefined,
      },
      {
        onSuccess: result => {
          logger.debug('[Step3Review] Nota de venta creada:', result.documentNumber);
          // Note: ref is NOT reset because we're navigating away
          onSubmit(result.id);
        },
        onError: err => {
          console.error('[Step3Review] Error:', err);
          // Reset both ref and state on error to allow retry
          isSubmittingRef.current = false;
          setIsLoading(false);
        },
      }
    );
  }, [session?.user?.id, productosConNombre, venta.clienteId, venta.mediaFiles, localNotas, onNotasChange, onSubmit, createNotaVenta]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-1">
          Confirma Nota de Venta
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Revisa los detalles antes de enviar
        </p>
      </div>

      {/* Cliente Section */}
      <div className="bg-blue-50 border-2 border-blue-300 rounded-3xl p-5">
        <p className="text-xs font-bold text-slate-600 mb-2 uppercase">Cliente</p>
        <h3 className="text-lg font-black text-slate-900">{cliente?.nombre}</h3>
        <p className="text-sm text-slate-600 mt-1">{cliente?.contacto?.email}</p>
        <p className="text-sm text-slate-600">{cliente?.contacto?.telefono}</p>
      </div>

      {/* Productos Section */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-slate-600 uppercase">Productos</p>
        {productosConNombre.map(item => {
          const subtotal = item.cantidad * item.precioUnitario;
          return (
            <div
              key={item.productoId}
              className="bg-white border border-slate-200 rounded-2xl p-4"
            >
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-black text-slate-900">{item.productName}</h4>
                <p className="text-sm font-bold text-slate-600">
                  ${subtotal.toLocaleString('es-CL')}
                </p>
              </div>
              <div className="flex items-center gap-6 text-sm text-slate-600">
                <span>{item.cantidad} x {item.unit}</span>
                <span className="font-bold">
                  ${item.precioUnitario.toLocaleString('es-CL')} c/u
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Notas Section */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-600 uppercase">
          Notas (Opcional)
        </label>
        <textarea
          value={localNotas}
          onChange={e => setLocalNotas(e.target.value)}
          placeholder="Agrega notas sobre esta nota de venta..."
          className="w-full rounded-2xl border border-slate-200 p-4 text-sm font-bold text-slate-900 placeholder-slate-400 resize-none h-24 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Media Attachments Section */}
      {venta.mediaFiles && venta.mediaFiles.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
            {venta.mediaFiles.length} archivo{venta.mediaFiles.length !== 1 ? 's' : ''} adjunto{venta.mediaFiles.length !== 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {venta.mediaFiles.map((file, index) => {
              const isImage = file.type.startsWith('image/');
              const isPdf = file.type === 'application/pdf';
              
              return (
                <div
                  key={`${file.name}-${index}`}
                  className="bg-slate-100 rounded-2xl overflow-hidden aspect-square flex items-center justify-center border-2 border-slate-300 relative"
                >
                  {isImage && (
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  {isPdf && (
                    <div className="flex flex-col items-center gap-2 p-4 text-center">
                      <FileText className="w-12 h-12 text-red-600" />
                      <span className="text-xs font-bold text-slate-600 px-2 line-clamp-2">
                        {file.name}
                      </span>
                    </div>
                  )}
                  {!isImage && !isPdf && (
                    <ImageIcon className="w-12 h-12 text-slate-400" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Totals Section */}
      <div className="bg-slate-50 rounded-3xl p-5 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm font-bold text-slate-600">Subtotal</span>
          <span className="text-lg font-black text-slate-900">
            ${netAmount.toLocaleString('es-CL')}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm font-bold text-slate-600">IVA (19%)</span>
          <span className="text-lg font-black text-slate-900">
            ${taxAmount.toLocaleString('es-CL')}
          </span>
        </div>
        <div className="h-px bg-slate-200" />
        <div className="flex justify-between items-center">
          <span className="text-sm font-bold text-slate-900">TOTAL</span>
          <span className="text-2xl font-black text-blue-600">
            ${totalAmount.toLocaleString('es-CL')}
          </span>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">Error al crear nota</p>
            <p className="text-xs text-red-700 mt-1">
              {error instanceof Error ? error.message : 'Error desconocido'}
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          onClick={onPrev}
          disabled={isLoading}
          className="flex-1 bg-white border-2 border-slate-200 text-slate-900 font-black rounded-3xl py-4 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <ChevronLeft className="w-5 h-5" />
          Atrás
        </button>
        <button
          onClick={handleConfirm}
          disabled={isLoading || venta.productos.length === 0}
          className="flex-1 bg-blue-600 text-white font-black rounded-3xl py-4 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            'Confirmar'
          )}
        </button>
      </div>
    </div>
  );
}
