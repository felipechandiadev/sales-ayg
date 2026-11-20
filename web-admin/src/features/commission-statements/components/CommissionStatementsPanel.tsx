"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Dialog, TextField } from '@felipechandiadev/ui';
import { CloseMonthWizard } from './CloseMonthWizard';
import {
  approveStatementAction,
  deleteStatementAction,
  exportStatementAction,
  generateStatementsAction,
  getStatementAction,
  payStatementAction,
  type CommissionStatement,
  type CommissionStatementDetail,
  type StatementLineKind,
  type StatementStatus,
} from '../actions/commission-statements.actions';

interface Props {
  period: string;
  statements: CommissionStatement[];
  /** Último mes cerrado (YYYY-MM): los meses en curso o futuros todavía no se pueden liquidar. */
  lastClosedPeriod: string;
}

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const periodName = (period: string) => `${MONTHS[Number(period.slice(5, 7)) - 1] ?? period} ${period.slice(0, 4)}`;

function shiftPeriod(period: string, delta: number): string {
  const [year, month] = period.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

const STATUS_STYLE: Record<StatementStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Borrador', className: 'bg-neutral-100 text-neutral-700' },
  APPROVED: { label: 'Aprobada · por pagar', className: 'bg-amber-100 text-amber-800' },
  PAID: { label: 'Pagada', className: 'bg-emerald-100 text-emerald-800' },
};

const KIND_LABEL: Record<StatementLineKind, string> = {
  SALE: 'Venta',
  PAYMENT: 'Cobro',
  CREDIT_NOTE: 'Nota de crédito',
  ADJUSTMENT: 'Ajuste',
};

function download(buffer: ArrayBuffer, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([buffer], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function CommissionStatementsPanel({ period, statements, lastClosedPeriod }: Props) {
  const router = useRouter();
  const closed = period <= lastClosedPeriod;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detail, setDetail] = useState<CommissionStatementDetail | null>(null);
  const [paying, setPaying] = useState<CommissionStatement | null>(null);
  const [reference, setReference] = useState('');
  const [wizardOpen, setWizardOpen] = useState(false);

  const goTo = (target: string) => router.push(`/admin/sellers/statements?period=${target}`);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción');
    } finally {
      setBusy(false);
    }
  };

  const generate = () =>
    run(async () => {
      const result = await generateStatementsAction(period);
      const skipped = result.skipped.length > 0 ? ` ${result.skipped.length} no se regeneraron porque ya están aprobadas o pagadas.` : '';
      setNotice(`Se generaron ${result.generated} liquidaciones de ${periodName(period)}.${skipped}`);
    });

  const openDetail = (statement: CommissionStatement) =>
    run(async () => {
      setDetail(await getStatementAction(statement.id));
    });

  const downloadFile = (statement: CommissionStatement, format: 'xlsx' | 'pdf') =>
    run(async () => {
      const buffer = await exportStatementAction(statement.id, format);
      download(
        buffer,
        `liquidacion-${statement.documentNumber}.${format}`,
        format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    });

  const submitPay = () =>
    run(async () => {
      if (!paying) return;
      await payStatementAction(paying.id, reference);
      setPaying(null);
      setReference('');
    });

  const totals = statements.reduce(
    (acc, s) => {
      acc.total += s.totalAmount;
      if (s.status !== 'PAID') acc.pending += s.totalAmount;
      return acc;
    },
    { total: 0, pending: 0 },
  );

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outlined" size="sm" onClick={() => goTo(shiftPeriod(period, -1))} aria-label="Mes anterior">
            ←
          </Button>
          <h2 className="min-w-40 text-center text-lg font-semibold capitalize text-neutral-900">{periodName(period)}</h2>
          <Button variant="outlined" size="sm" disabled={period >= lastClosedPeriod} onClick={() => goTo(shiftPeriod(period, 1))} aria-label="Mes siguiente">
            →
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outlined" size="sm" disabled={busy || !closed} onClick={generate}>
            Solo generar borradores
          </Button>
          <Button variant="primary" size="sm" disabled={busy || !closed} onClick={() => setWizardOpen(true)}>
            Cierre de {periodName(period)}
          </Button>
        </div>
      </div>

      {!closed && <Alert variant="info">Solo se pueden liquidar meses cerrados.</Alert>}
      {notice && <Alert variant="info">{notice}</Alert>}
      {error && !paying && <Alert variant="error">{error}</Alert>}

      {statements.length === 0 ? (
        <p className="text-sm text-neutral-500">No hay liquidaciones de este mes todavía.</p>
      ) : (
        <>
          <p className="text-sm text-neutral-600">
            Total del mes: <span className="font-semibold text-neutral-900">{money(totals.total)}</span> · por pagar:{' '}
            <span className="font-semibold text-neutral-900">{money(totals.pending)}</span>
          </p>
          <div className="overflow-x-auto rounded-lg border border-neutral-200">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-left text-neutral-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Vendedor</th>
                  <th className="hidden px-3 py-2 font-medium sm:table-cell">Documento</th>
                  <th className="hidden px-3 py-2 text-right font-medium md:table-cell">Base neta</th>
                  <th className="px-3 py-2 text-right font-medium">Comisión</th>
                  <th className="hidden px-3 py-2 text-right font-medium md:table-cell">Ajustes</th>
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                  <th className="px-3 py-2 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {statements.map((s) => {
                  const style = STATUS_STYLE[s.status];
                  return (
                    <tr key={s.id} className="border-t border-neutral-100 align-top">
                      <td className="px-3 py-2">
                        {s.sellerName}
                        <span className="block text-xs text-neutral-500">
                          {s.planName ? `Plan ${s.planName} · ${s.attainmentPercent ?? 0}% de la meta` : `${s.percentage}% · ${s.commissionType === 'COLLECTION' ? 'cobranza' : 'ventas'}`}
                        </span>
                      </td>
                      <td className="hidden px-3 py-2 sm:table-cell">{s.documentNumber}</td>
                      <td className="hidden px-3 py-2 text-right md:table-cell">{money(s.base)}</td>
                      <td className="px-3 py-2 text-right">{money(s.commissionAmount)}</td>
                      <td className="hidden px-3 py-2 text-right md:table-cell">{s.adjustmentsAmount !== 0 ? money(s.adjustmentsAmount) : '—'}</td>
                      <td className="px-3 py-2 text-right font-semibold">{money(s.totalAmount)}</td>
                      <td className="px-3 py-2">
                        <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          <Button variant="text" size="sm" disabled={busy} onClick={() => openDetail(s)}>
                            Detalle
                          </Button>
                          {s.status === 'DRAFT' && (
                            <>
                              <Button variant="text" size="sm" disabled={busy} onClick={() => run(() => approveStatementAction(s.id))}>
                                Aprobar
                              </Button>
                              <Button variant="text" size="sm" disabled={busy} onClick={() => run(() => deleteStatementAction(s.id))}>
                                Eliminar
                              </Button>
                            </>
                          )}
                          {s.status === 'APPROVED' && (
                            <Button
                              variant="text"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setError(null);
                                setReference('');
                                setPaying(s);
                              }}
                            >
                              Marcar pagada
                            </Button>
                          )}
                          <Button variant="text" size="sm" disabled={busy} onClick={() => downloadFile(s, 'xlsx')}>
                            Excel
                          </Button>
                          <Button variant="text" size="sm" disabled={busy} onClick={() => downloadFile(s, 'pdf')}>
                            PDF
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <CloseMonthWizard
        open={wizardOpen}
        period={period}
        periodLabel={periodName(period)}
        onClose={() => {
          setWizardOpen(false);
          router.refresh();
        }}
      />

      <Dialog open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.documentNumber} · ${detail.sellerName}` : 'Liquidación'} size="md" hideActions>
        {detail && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              {periodName(detail.period)} · {STATUS_STYLE[detail.status].label}. Una vez aprobada, la liquidación no cambia: si después se anula un
              documento de este mes, la diferencia entra como ajuste en la liquidación siguiente.
            </p>
            <table className="w-full text-sm">
              <thead className="text-left text-neutral-500">
                <tr>
                  <th className="py-1 font-medium">Fecha</th>
                  <th className="py-1 font-medium">Detalle</th>
                  <th className="py-1 text-right font-medium">Aporte neto</th>
                  <th className="py-1 text-right font-medium">Comisión</th>
                </tr>
              </thead>
              <tbody>
                {detail.lines.map((line) => (
                  <tr key={line.id} className="border-t border-neutral-100">
                    <td className="py-1">{line.documentDate ? new Date(line.documentDate).toLocaleDateString('es-CL') : '—'}</td>
                    <td className="py-1">
                      {KIND_LABEL[line.kind]} {line.documentNumber ?? ''}
                      {line.note && <span className="block text-xs text-neutral-500">{line.note}</span>}
                    </td>
                    <td className="py-1 text-right">{line.kind === 'ADJUSTMENT' ? '—' : money(line.net)}</td>
                    <td className="py-1 text-right">{line.commissionAmount != null ? money(line.commissionAmount) : '—'}</td>
                  </tr>
                ))}
                {detail.lines.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-3 text-neutral-500">
                      Sin documentos en el período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {detail.planName && <p className="text-xs text-neutral-500">Con plan escalonado, la comisión se calcula por tramos sobre el total del mes y no por documento.</p>}
            <div className="flex justify-end">
              <Button type="button" variant="outlined" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={!!paying} onClose={() => setPaying(null)} title="Marcar liquidación como pagada" size="xs" hideActions>
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">
            {paying ? `${paying.sellerName} · ${money(paying.totalAmount)}. ` : ''}Se registrará la salida desde el banco y el pago quedará en la contabilidad.
          </p>
          <TextField label="Referencia del pago (opcional)" value={reference} onChange={(e) => setReference(e.target.value)} />
          {error && <Alert variant="error">{error}</Alert>}
          <div className="flex justify-between gap-3 pt-2">
            <Button type="button" variant="outlined" onClick={() => setPaying(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" onClick={submitPay} disabled={busy}>
              Confirmar pago
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
