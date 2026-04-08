'use client';

import React, { useState, useMemo } from 'react';
import { useProductos } from '@/features/productos/hooks/useProductos';
import { useProductImages } from '@/features/productos/hooks/useProductImages';
import { useClientes } from '@/features/clientes/hooks/useClientes';
import { ChevronRight, Minus, Plus, CheckCircle, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { VentaWizardState } from '@/app/(main)/nueva-venta/page';
import Image from 'next/image';

interface Step2Props {
  venta: VentaWizardState;
  onProductosChange: (
    productos: Array<{
      productoId: string;
      cantidad: number;
      precioUnitario: number;
    }>
  ) => void;
  onNext: () => void;
  onPrev: () => void;
}

export function Step2SelectProducts({
  venta,
  onProductosChange,
  onNext,
  onPrev,
}: Step2Props) {
  const { data: productos, isLoading: productosLoading, error: productosError } = useProductos();
  const productIds = useMemo(() => productos.map(p => p.id), [productos]);
  const { images: productImages } = useProductImages(productIds);
  const { data: clientes } = useClientes();
  const [localProducts, setLocalProducts] = useState(venta.productos);

  const cliente = clientes.find(c => c.id === venta.clienteId);

  const handleAddProduct = (productoId: string, precio: number) => {
    const exists = localProducts.find(p => p.productoId === productoId);
    if (!exists) {
      setLocalProducts([
        ...localProducts,
        { productoId, cantidad: 1, precioUnitario: precio },
      ]);
    }
  };

  const handleUpdateQuantity = (productoId: string, cantidad: number) => {
    if (cantidad === 0) {
      setLocalProducts(localProducts.filter(p => p.productoId !== productoId));
    } else {
      setLocalProducts(
        localProducts.map(p =>
          p.productoId === productoId ? { ...p, cantidad } : p
        )
      );
    }
  };

  const handleNext = () => {
    onProductosChange(localProducts);
    onNext();
  };

  const total = localProducts.reduce(
    (sum, p) => sum + p.cantidad * p.precioUnitario,
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-1">
          Agrega Productos
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Vendiendo a: <span className="text-blue-600">{cliente?.nombre}</span>
        </p>
      </div>

      {productosLoading && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">Cargando productos...</p>
        </div>
      )}

      {productosError && (
        <div className="p-4 bg-red-50 rounded-3xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">Error al cargar productos</p>
            <p className="text-xs text-red-700">{productosError.message}</p>
          </div>
        </div>
      )}

      {!productosLoading && !productosError && productos.length === 0 && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">No hay productos disponibles</p>
        </div>
      )}

      {!productosLoading && !productosError && productos.length > 0 && (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {productos.map(producto => {
            const selected = localProducts.find(p => p.productoId === producto.id);
            const imageUrl = productImages[producto.id] || producto.imageUrl;

            if (selected) {
              return (
                <div
                  key={producto.id}
                  className="bg-blue-50 border-2 border-blue-300 rounded-3xl p-5"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    {/* Product Image */}
                    <div className="w-20 h-20 bg-slate-200 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={producto.name}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-400" />
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-black text-slate-900 mb-1 truncate">
                        {producto.name}
                      </h3>
                      <p className="text-xs text-slate-600 font-bold">
                        ${producto.price.toLocaleString('es-CL')} / {producto.unit.name}
                      </p>
                    </div>

                    <CheckCircle className="w-6 h-6 text-blue-600 shrink-0" />
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() =>
                        handleUpdateQuantity(producto.id, selected.cantidad - 1)
                      }
                      className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Minus className="w-4 h-4 text-slate-600" />
                    </button>
                    <div className="flex-1">
                      <input
                        type="number"
                        value={selected.cantidad}
                        onChange={e =>
                          handleUpdateQuantity(
                            producto.id,
                            Math.max(0, parseInt(e.target.value) || 0)
                          )
                        }
                        className="w-full text-center font-black text-lg border border-slate-200 rounded-lg p-2"
                      />
                    </div>
                    <button
                      onClick={() =>
                        handleUpdateQuantity(producto.id, selected.cantidad + 1)
                      }
                      className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Plus className="w-4 h-4 text-slate-600" />
                    </button>
                    <div className="text-right">
                      <p className="text-xs text-slate-600 font-bold">Sub Total</p>
                      <p className="font-black text-lg text-blue-600">
                        ${(selected.cantidad * producto.price).toLocaleString('es-CL')}
                      </p>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={producto.id}
                onClick={() => handleAddProduct(producto.id, producto.price)}
                className="w-full bg-white border border-slate-200 rounded-3xl p-5 hover:border-slate-300 text-left transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Product Image */}
                  <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={producto.name}
                        width={80}
                        height={80}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-slate-300" />
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-slate-900 mb-1 truncate">
                      {producto.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-bold">
                      ${producto.price.toLocaleString('es-CL')} / {producto.unit.name}
                    </p>
                  </div>

                  <Plus className="w-5 h-5 text-slate-400 shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Summary */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-2 sticky bottom-28">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
            Total de venta
          </p>
          <p className="text-xl font-black text-blue-600">
            ${total.toLocaleString('es-CL')}
          </p>
        </div>
        <p className="text-xs text-slate-600 font-bold mb-2">
          {localProducts.length} producto{localProducts.length !== 1 ? 's' : ''} seleccionado
          {localProducts.length !== 1 ? 's' : ''}
        </p>

        <div className="flex gap-2">
          <button
            onClick={onPrev}
            className="flex-1 bg-white border-2 border-slate-200 text-slate-900 font-black rounded-3xl py-2 text-sm hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            Atrás
          </button>
          <button
            onClick={handleNext}
            disabled={localProducts.length === 0}
            className="flex-1 bg-blue-600 text-white font-black rounded-3xl py-2 text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            Revisar <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
