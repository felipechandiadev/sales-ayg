'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { SellerDetail } from '../../types/seller-detail.types';
import { AssignCustomerDialog } from '../AssignCustomerDialog';

interface AssignedCustomersSectionProps {
  seller: SellerDetail | null;
  onUpdate?: () => void;
}

export function AssignedCustomersSection({ seller, onUpdate }: AssignedCustomersSectionProps) {
  const [showDialog, setShowDialog] = useState(false);

  if (!seller) return null;

  const customers = seller.assignedCustomers || [];
  const totalSales = customers.reduce((sum, c) => sum + (c.totalSales || 0), 0);

  return (
    <div className="space-y-4">
      {/* Tarjeta: Resumen de clientes */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-4">Resumen de Clientes Asignados</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Total de clientes */}
          <div>
            <p className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
              Total de Clientes
            </p>
            <p className="text-lg font-bold text-foreground">{customers.length}</p>
          </div>

          {/* Ventas totales */}
          <div>
            <p className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
              Ventas Totales
            </p>
            <p className="text-lg font-bold text-primary">
              ${(totalSales / 1000000).toFixed(1)}M
            </p>
          </div>

          {/* Promedio por cliente */}
          <div>
            <p className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
              Promedio Venta/Cliente
            </p>
            <p className="text-lg font-bold text-foreground">
              ${customers.length > 0 ? ((totalSales / customers.length) / 1000000).toFixed(2) : '0'}M
            </p>
          </div>
        </div>
      </div>

      {/* Tarjeta: Lista de clientes */}
      {customers.length > 0 ? (
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-600 uppercase">
              Clientes
            </h3>
            <button
              onClick={() => setShowDialog(true)}
              className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition"
            >
              <Plus size={14} />
              Asignar Cliente
            </button>
          </div>

          <div className="divide-y divide-gray-200">
            {customers.map((customer, idx) => (
              <div key={customer.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {idx + 1}. {customer.name}
                  </p>
                  {customer.lastSaleDate && (
                    <p className="text-xs text-neutral-500 mt-1">
                      {new Date(customer.lastSaleDate).toLocaleDateString('es-CL')}
                    </p>
                  )}
                </div>

                <div className="text-right ml-4">
                  {customer.totalSales !== undefined && (
                    <p className="text-sm font-medium text-primary">
                      ${customer.totalSales.toLocaleString('es-CL')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center space-y-3">
          <p className="text-sm text-neutral-600">No hay clientes asignados</p>
          <button
            onClick={() => setShowDialog(true)}
            className="inline-flex items-center gap-1 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700 transition"
          >
            <Plus size={16} />
            Asignar Primer Cliente
          </button>
        </div>
      )}

      {/* Dialog para asignar cliente */}
      {showDialog && (
        <AssignCustomerDialog
          sellerId={seller.id}
          sellerName={
            seller.person?.firstName
              ? `${seller.person.firstName} ${seller.person.lastName || ''}`.trim()
              : seller.person?.businessName || seller.user?.userName || 'Vendedor'
          }
          onClose={() => setShowDialog(false)}
          onSuccess={onUpdate}
        />
      )}
    </div>
  );
}
