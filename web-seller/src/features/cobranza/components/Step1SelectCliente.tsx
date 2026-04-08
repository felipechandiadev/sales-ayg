'use client';

/**
 * Step 1: Select Client
 * Allows user to select a customer for payment processing
 */

import React, { useState, useMemo } from 'react';
import { useClientes } from '@/features/clientes/hooks/useClientes';
import { CheckCircle, ChevronRight, AlertCircle, Search } from 'lucide-react';

interface Step1SelectClienteProps {
  selectedClienteId?: string;
  onClienteSelect: (clienteId: string) => void;
  onNext: () => void;
}

export function Step1SelectCliente({
  selectedClienteId,
  onClienteSelect,
  onNext,
}: Step1SelectClienteProps) {
  const { data: clientes, isLoading, error } = useClientes();
  const [searchTerm, setSearchTerm] = useState('');

  // Filter clients by search term in real-time
  const filteredClientes = useMemo(() => {
    if (!searchTerm.trim()) return clientes;

    const term = searchTerm.toLowerCase();
    return clientes.filter(
      cliente =>
        cliente.nombre.toLowerCase().includes(term) ||
        cliente.contacto?.email?.toLowerCase().includes(term) ||
        cliente.contacto?.telefono?.includes(searchTerm)
    );
  }, [clientes, searchTerm]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Selecciona un Cliente
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Elige el cliente para registrar el pago
        </p>
      </div>

      {isLoading && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">Cargando clientes...</p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 rounded-3xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">Error al cargar clientes</p>
            <p className="text-xs text-red-700">{error.message}</p>
          </div>
        </div>
      )}

      {!isLoading && !error && clientes.length === 0 && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">No tienes clientes asignados</p>
        </div>
      )}

      {!isLoading && !error && clientes.length > 0 && (
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar cliente por nombre, email o teléfono..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold text-slate-900 placeholder-slate-400"
            />
          </div>

          {/* Clients List */}
          {filteredClientes.length === 0 ? (
            <div className="p-6 bg-slate-50 rounded-3xl text-center">
              <p className="text-slate-600 font-bold">No se encontraron clientes</p>
              {searchTerm && (
                <p className="text-xs text-slate-500 mt-2">
                  Intenta con otro término de búsqueda
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClientes.map(cliente => (
                <div
                  key={cliente.id}
                  className={`w-full p-5 rounded-3xl border-2 transition-all ${
                    selectedClienteId === cliente.id
                      ? 'bg-blue-50 border-blue-300'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    onClick={() => onClienteSelect(cliente.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-black text-slate-900 mb-1">
                          {cliente.nombre}
                        </h3>
                        <p className="text-xs text-slate-600 font-bold">
                          Deuda: ${cliente.deuda.toLocaleString('es-CL')}
                        </p>
                      </div>
                      {selectedClienteId === cliente.id && (
                        <CheckCircle className="w-6 h-6 text-blue-600 shrink-0" />
                      )}
                    </div>
                  </button>

                  {selectedClienteId === cliente.id && (
                    <button
                      onClick={onNext}
                      className="w-full bg-blue-600 text-white p-4 rounded-2xl font-black uppercase tracking-widest mt-4 shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      Continuar <ChevronRight className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
