'use client';

import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Clock, Wallet } from 'lucide-react';
import { useMyStatements, useStatementDetail } from '@/features/liquidaciones/hooks/useLiquidaciones';
import type { CommissionStatement, StatementLineKind, StatementStatus } from '@/features/liquidaciones/services/liquidaciones.service';

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const periodName = (period: string) => `${MONTHS[Number(period.slice(5, 7)) - 1] ?? period} ${period.slice(0, 4)}`;

const STATUS_UI: Record<Exclude<StatementStatus, 'DRAFT'>, { label: string; className: string; Icon: typeof Clock }> = {
  APPROVED: { label: 'Aprobada · por pagar', className: 'bg-amber-50 text-amber-700 border-amber-100', Icon: Clock },
  PAID: { label: 'Pagada', className: 'bg-emerald-50 text-emerald-700 border-emerald-100', Icon: CheckCircle2 },
};

const KIND_LABEL: Record<StatementLineKind, string> = {
  SALE: 'Venta',
  PAYMENT: 'Cobro',
  CREDIT_NOTE: 'Nota de crédito',
  ADJUSTMENT: 'Ajuste',
};

function StatementDetail({ id }: { id: string }) {
  const { data, isLoading, error } = useStatementDetail(id);
  if (isLoading) return <p className="text-sm text-slate-500">Cargando detalle...</p>;
  if (error || !data) return <p className="text-sm text-red-600">No se pudo cargar el detalle.</p>;

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="text-slate-500">{data.commissionType === 'COLLECTION' ? 'Cobrado neto' : 'Ventas netas'}</dt>
        <dd className="text-right font-medium">{money(data.commissionType === 'COLLECTION' ? data.netCollected : data.netSales)}</dd>
        {data.commissionType === 'SALES' && (
          <>
            <dt className="text-slate-500">Notas de crédito</dt>
            <dd className="text-right font-medium">-{money(data.creditNotesNet)}</dd>
          </>
        )}
        <dt className="text-slate-500">{data.planName ? `Plan ${data.planName}` : 'Porcentaje'}</dt>
        <dd className="text-right font-medium">{data.planName ? `${data.attainmentPercent ?? 0}% de la meta` : `${data.percentage}%`}</dd>
        <dt className="text-slate-500">Comisión del mes</dt>
        <dd className="text-right font-medium">{money(data.commissionAmount)}</dd>
        {data.adjustmentsAmount !== 0 && (
          <>
            <dt className="text-slate-500">Ajustes</dt>
            <dd className="text-right font-medium">{money(data.adjustmentsAmount)}</dd>
          </>
        )}
      </dl>

      {data.lines.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 text-sm">
          {data.lines.map((line) => (
            <li key={line.id} className="flex items-start justify-between gap-3 p-3">
              <div>
                <p className="font-medium text-slate-800">
                  {KIND_LABEL[line.kind]} {line.documentNumber ?? ''}
                </p>
                <p className="text-xs text-slate-500">
                  {line.documentDate ? new Date(line.documentDate).toLocaleDateString('es-CL') : line.note}
                </p>
              </div>
              <div className="text-right">
                {line.kind !== 'ADJUSTMENT' && <p className="text-slate-700">{money(line.net)}</p>}
                {line.commissionAmount != null && <p className="text-xs text-slate-500">comisión {money(line.commissionAmount)}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {data.paidAt && (
        <p className="text-xs text-slate-500">
          Pagada el {new Date(data.paidAt).toLocaleDateString('es-CL')}
          {data.paymentReference ? ` · ref. ${data.paymentReference}` : ''}
        </p>
      )}
    </div>
  );
}

function StatementCard({ statement }: { statement: CommissionStatement }) {
  const [open, setOpen] = useState(false);
  const ui = STATUS_UI[statement.status as 'APPROVED' | 'PAID'];
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <button type="button" className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <div>
          <p className="font-semibold capitalize text-slate-900">{periodName(statement.period)}</p>
          <p className="text-xs text-slate-500">{statement.documentNumber}</p>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-lg font-bold text-slate-900">{money(statement.totalAmount)}</p>
          {open ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
        </div>
      </button>
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${ui.className}`}>
        <ui.Icon className="h-3.5 w-3.5" />
        {ui.label}
      </span>
      {open && <StatementDetail id={statement.id} />}
    </li>
  );
}

export default function LiquidacionesPage() {
  const { data: statements = [], isLoading, error } = useMyStatements();

  return (
    <main className="p-6 space-y-6 pb-32">
      {isLoading && <p className="text-sm text-slate-500">Cargando liquidaciones...</p>}
      {error && <p className="text-sm text-red-600">No se pudieron cargar tus liquidaciones.</p>}

      {!isLoading && !error && statements.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 p-8 text-center">
          <Wallet className="h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-600">Aún no tienes liquidaciones de comisión aprobadas.</p>
        </div>
      )}

      <ul className="space-y-3">
        {statements.map((statement) => (
          <StatementCard key={statement.id} statement={statement} />
        ))}
      </ul>
    </main>
  );
}
