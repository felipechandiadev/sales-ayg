import React from 'react';
import { DateTimeUtil } from '@/shared/utils/date-time.util';
import type { SaleNote } from '../types/sales.types';

interface Props {
  note: SaleNote | null;
}

const VAT_RATE = 0.19; // Default IVA used when metadata not provided

export default function SaleNotePrint({ note }: Props) {
  if (!note) return null;

  const amount = (note as any).amount ?? note.total ?? 0;
  const items = note.metadata?.items ?? (note as any).metadata?.items ?? [];

  const netAmount = note.metadata?.netAmount ?? (items.length > 0 ? items.reduce((s: number, it: any) => s + (it.total ?? 0), 0) : Math.round(amount / (1 + VAT_RATE)));
  const taxAmount = note.metadata?.taxAmount ?? (amount - netAmount);

  const customerPerson = (note as any).customer?.person;
  const displayName = ((customerPerson?.businessName) ?? (`${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`).trim()) || note.customerName;

  return (
    <div className="p-8 text-sm text-gray-800 bg-white shadow-sm border">
      <header className="flex justify-between items-start mb-6 border-b pb-4">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-widest">Sociedad Comercial e Industrial</p>
          <h1 className="text-xl font-extrabold">Aparicio y Garcia Ltda</h1>
          <p className="text-sm">RUT: 76.019.456-8</p>
          <p className="text-xs">Panamericana Sur km 342 · Parral · Chile</p>
        </div>
        <div className="text-right">
          <h2 className="text-sm font-semibold uppercase">NOTA DE VENTA</h2>
          <p className="text-xs">Fecha: {new Date(note.createdAt).toLocaleDateString('es-CL')}</p>
          <p className="mt-2 text-sm font-medium">Folio {note.documentNumber}</p>
        </div>
      </header>

      <section className="mb-4">
        <div className="flex justify-between">
          <div>
            <p className="text-xs text-gray-600">Cliente</p>
            <p className="font-medium">{displayName}</p>
            {customerPerson?.documentNumber && (
              <p className="text-xs text-gray-600">{customerPerson.documentType} {customerPerson.documentNumber}</p>
            )}
            {customerPerson?.address && <p className="text-xs">{customerPerson.address}</p>}
            {customerPerson?.phone && <p className="text-xs">{customerPerson.phone}</p>}
          </div>
          {/* Intentionally omit `status` from the printed document */}
        </div>
      </section>

      <div className="w-full text-sm mb-4">
        {items.length === 0 ? (
          <p className="text-sm text-gray-600">No hay detalle de ítems disponible para esta nota.</p>
        ) : (
          <table className="w-full text-sm border-collapse mb-4">
            <thead>
                <tr className="text-left text-xs text-gray-600 uppercase">
                  <th className="pb-2">Producto</th>
                  <th className="pb-2">Unidad</th>
                  <th className="pb-2 text-right">Cantidad</th>
                  <th className="pb-2 text-right">P.Unit</th>
                  <th className="pb-2 text-right">Total</th>
                </tr>
            </thead>
            <tbody>
              {items.map((it: any, idx: number) => (
                <tr key={idx} className="border-t">
                  <td className="py-2">{it.productName}</td>
                  <td className="py-2">{(it.unit && it.unit.symbol) ?? (it.unitName ?? '')}</td>
                  <td className="py-2 text-right">{it.quantity}</td>
                  <td className="py-2 text-right">{(it.unitPrice ?? 0).toLocaleString('es-CL')}</td>
                  <td className="py-2 text-right">{(it.total ?? 0).toLocaleString('es-CL')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex justify-end">
        <div className="w-1/3">
          <div className="flex justify-between py-1">
            <span className="text-sm text-gray-600">Neto</span>
            <span className="font-medium">{netAmount.toLocaleString('es-CL')}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-sm text-gray-600">Impuesto ({Math.round(VAT_RATE * 100)}%)</span>
            <span className="font-medium">{taxAmount.toLocaleString('es-CL')}</span>
          </div>
          <div className="flex justify-between py-2 border-t mt-2">
            <span className="text-base font-semibold">Total</span>
            <span className="text-base font-semibold">{amount.toLocaleString('es-CL')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
