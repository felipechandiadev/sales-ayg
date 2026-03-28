'use client';

import React, { useState } from 'react';
import { PRODUCTOS_MOCK } from '@/lib/mocks/productos.mock';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';
import { ChevronRight, Minus, Plus, CheckCircle } from 'lucide-react';
import { VentaWizardState } from '@/app/(main)/nueva-venta/page';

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
  const cliente = CLIENTES_MOCK.find(c => c.id === venta.clienteId);
  const [localProducts, setLocalProducts] = useState(venta.productos);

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

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {PRODUCTOS_MOCK.map(producto => {
          const selected = localProducts.find(
            p => p.productoId === producto.id
          );

          if (selected) {
            return (
              <div
                key={producto.id}
                className="bg-blue-50 border-2 border-blue-300 rounded-3xl p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-black text-slate-900 mb-1">
                      {producto.nombre}
                    </h3>
                    <p className="text-xs text-slate-600 font-bold">
                      ${producto.precio.toLocaleString('es-AR')} / {producto.unidad}
                    </p>
                  </div>
                  <CheckCircle className="w-6 h-6 text-blue-600" />
                </div>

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
                      ${(selected.cantidad * producto.precio).toLocaleString('es-AR')}
                    </p>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <button
              key={producto.id}
              onClick={() => handleAddProduct(producto.id, producto.precio)}
              className="w-full bg-white border border-slate-200 rounded-3xl p-5 hover:border-slate-300 text-left transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-black text-slate-900 mb-1">
                    {producto.nombre}
                  </h3>
                  <p className="text-xs text-slate-600 font-bold">
                    ${producto.precio.toLocaleString('es-AR')} / {producto.unidad}
                  </p>
                </div>
                <Plus className="w-5 h-5 text-slate-400" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Summary */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sticky bottom-32">
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm font-bold text-slate-600 uppercase tracking-widest">
            Total de venta
          </p>
          <p className="text-4xl font-black text-blue-600">
            ${total.toLocaleString('es-AR')}
          </p>
        </div>
        <p className="text-xs text-slate-600 font-bold mb-4">
          {localProducts.length} producto{localProducts.length !== 1 ? 's' : ''} seleccionado
          {localProducts.length !== 1 ? 's' : ''}
        </p>

        <div className="flex gap-3">
          <button
            onClick={onPrev}
            className="flex-1 bg-white border-2 border-slate-200 text-slate-900 p-4 rounded-[1.5rem] font-black uppercase tracking-widest"
          >
            Atrás
          </button>
          <button
            onClick={handleNext}
            disabled={localProducts.length === 0}
            className="flex-1 bg-blue-600 text-white p-4 rounded-[1.5rem] font-black uppercase tracking-widest shadow-lg disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            Revisar <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
