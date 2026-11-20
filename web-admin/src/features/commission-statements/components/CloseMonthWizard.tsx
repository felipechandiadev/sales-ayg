"use client";

import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Dialog, Stepper, TextField } from '@felipechandiadev/ui';
import { WizardFooter } from '@/shared/components/ui/Wizard/WizardFooter';
import {
  approveAllStatementsAction,
  generateStatementsAction,
  getStatementsAction,
  payAllStatementsAction,
  type CommissionStatement,
} from '../actions/commission-statements.actions';

interface Props {
  open: boolean;
  /** Mes a cerrar (YYYY-MM). Debe ser un mes ya cerrado. */
  period: string;
  periodLabel: string;
  onClose: () => void;
}

const STEPS = [
  { id: 'generar', title: 'Generar', description: 'Calcular las liquidaciones del mes' },
  { id: 'revisar', title: 'Revisar', description: 'Comprobar montos y ajustes' },
  { id: 'aprobar', title: 'Aprobar', description: 'Contabilizar la comisión' },
  { id: 'pagar', title: 'Pagar', description: 'Registrar el pago' },
];

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;

/**
 * Cierre de mes de comisiones, paso a paso: generar → revisar → aprobar → pagar.
 * El orden importa y aprobar y pagar dejan asientos contables, así que cada paso exige que el anterior esté hecho.
 * Se puede dejar a medias y retomar: el asistente lee el estado real de las liquidaciones al abrirse y en cada paso.
 */
export function CloseMonthWizard({ open, period, periodLabel, onClose }: Props) {
  const [step, setStep] = useState(0);
  const [statements, setStatements] = useState<CommissionStatement[]>([]);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setStatements(await getStatementsAction(period));
  }, [period]);

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción');
    } finally {
      setBusy(false);
    }
  }, []);

  // El mensaje de un paso no debe quedarse en el siguiente.
  useEffect(() => {
    setNotice(null);
  }, [step]);

  // Al abrir, parte del estado real: si ya hay liquidaciones se salta al primer paso pendiente.
  useEffect(() => {
    if (!open) return;
    setError(null);
    setNotice(null);
    setReference('');
    void run(async () => {
      const current = await getStatementsAction(period);
      setStatements(current);
      const hasDrafts = current.some((s) => s.status === 'DRAFT');
      setStep(current.length === 0 ? 0 : hasDrafts ? 1 : 3);
    });
  }, [open, period, run]);

  const drafts = statements.filter((s) => s.status === 'DRAFT');
  const approved = statements.filter((s) => s.status === 'APPROVED');
  const paid = statements.filter((s) => s.status === 'PAID');
  const sum = (list: CommissionStatement[]) => list.reduce((total, s) => total + s.totalAmount, 0);
  const withAdjustments = statements.filter((s) => s.adjustmentsAmount !== 0);

  const generate = () =>
    run(async () => {
      const result = await generateStatementsAction(period);
      await reload();
      setNotice(
        `Se generaron ${result.generated} liquidaciones.` +
          (result.skipped.length > 0 ? ` ${result.skipped.length} ya estaban aprobadas o pagadas y no se tocaron.` : ''),
      );
    });

  const approveAll = () =>
    run(async () => {
      const result = await approveAllStatementsAction(period);
      await reload();
      setNotice(`Se aprobaron ${result.approved} liquidaciones.` + (result.failed > 0 ? ` ${result.failed} fallaron y siguen en borrador.` : ''));
    });

  const payAll = () =>
    run(async () => {
      const result = await payAllStatementsAction(period, reference);
      await reload();
      setNotice(`Se marcaron ${result.paid} liquidaciones como pagadas.` + (result.failed > 0 ? ` ${result.failed} fallaron.` : ''));
    });

  // Cada paso exige que el anterior esté hecho.
  const nextDisabled =
    (step === 0 && statements.length === 0) || (step === 2 && drafts.length > 0);

  const handleNext = () => {
    if (step >= STEPS.length - 1) onClose();
    else setStep(step + 1);
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Cierre de comisiones · ${periodLabel}`} size="lg" hideActions>
      <Stepper
        steps={STEPS}
        activeIndex={step}
        allowClickCompletedSteps={!busy}
        onCompletedStepClick={(index) => setStep(index)}
        footer={
          <WizardFooter
            step={step}
            total={STEPS.length}
            busy={busy}
            nextDisabled={nextDisabled}
            onCancel={onClose}
            onBack={() => setStep(Math.max(0, step - 1))}
            onNext={handleNext}
            finishLabel="Terminar"
          />
        }
      >
        <div className="space-y-4 py-2">
          {error && <Alert variant="error">{error}</Alert>}
          {notice && <Alert variant="info">{notice}</Alert>}

          {step === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-700">
                Se calcula la comisión de cada vendedor para {periodLabel} con las ventas, cobros y notas de crédito del mes. Los borradores se pueden
                regenerar las veces que haga falta; las liquidaciones ya aprobadas no se tocan.
              </p>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div className="rounded-md bg-neutral-50 p-3">
                  <p className="text-xl font-bold">{drafts.length}</p>
                  <p className="text-neutral-600">Borradores</p>
                </div>
                <div className="rounded-md bg-neutral-50 p-3">
                  <p className="text-xl font-bold">{approved.length}</p>
                  <p className="text-neutral-600">Aprobadas</p>
                </div>
                <div className="rounded-md bg-neutral-50 p-3">
                  <p className="text-xl font-bold">{paid.length}</p>
                  <p className="text-neutral-600">Pagadas</p>
                </div>
              </div>
              <Button type="button" variant="primary" size="sm" onClick={generate} disabled={busy}>
                {statements.length === 0 ? 'Generar liquidaciones' : 'Regenerar borradores'}
              </Button>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-700">Revisa los montos antes de aprobar. Los ajustes vienen de liquidaciones anteriores corregidas por documentos anulados o notas de crédito.</p>
              <div className="max-h-72 overflow-auto rounded-lg border border-neutral-200">
                <table className="w-full text-sm">
                  <thead className="bg-neutral-50 text-left text-neutral-600">
                    <tr>
                      <th className="px-3 py-2 font-medium">Vendedor</th>
                      <th className="px-3 py-2 text-right font-medium">Comisión</th>
                      <th className="px-3 py-2 text-right font-medium">Ajustes</th>
                      <th className="px-3 py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statements.map((s) => (
                      <tr key={s.id} className="border-t border-neutral-100">
                        <td className="px-3 py-2">
                          {s.sellerName}
                          <span className="block text-xs text-neutral-500">
                            {s.planName ? `Plan ${s.planName} · ${s.attainmentPercent ?? 0}% de la meta` : `${s.percentage}% sobre ${money(s.base)}`}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">{money(s.commissionAmount)}</td>
                        <td className={`px-3 py-2 text-right ${s.adjustmentsAmount !== 0 ? 'font-medium text-amber-700' : ''}`}>
                          {s.adjustmentsAmount !== 0 ? money(s.adjustmentsAmount) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">{money(s.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm font-semibold text-neutral-900">Total del mes: {money(statements.reduce((t, s) => t + s.totalAmount, 0))}</p>
              {withAdjustments.length > 0 && (
                <Alert variant="warning">
                  {withAdjustments.length} liquidación(es) incluyen ajustes de meses anteriores. Puedes ver el detalle en la lista de liquidaciones.
                </Alert>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              {drafts.length > 0 ? (
                <>
                  <p className="text-sm text-neutral-700">
                    Al aprobar, las liquidaciones quedan fijas y se registra el gasto por comisiones contra comisiones por pagar. Los vendedores reciben un
                    aviso.
                  </p>
                  <div className="rounded-md bg-neutral-50 p-4 text-sm">
                    <p>
                      <span className="font-semibold">{drafts.length}</span> liquidaciones por <span className="font-semibold">{money(sum(drafts))}</span>
                    </p>
                    <p className="mt-1 text-neutral-600">Débito 5.2.01 Comisiones de Ventas · Crédito 2.1.02 Comisiones por Pagar</p>
                  </div>
                  <Button type="button" variant="primary" size="sm" onClick={approveAll} disabled={busy}>
                    Aprobar {drafts.length} liquidaciones
                  </Button>
                </>
              ) : (
                <Alert variant="success">Todas las liquidaciones del mes están aprobadas. Puedes pasar al pago.</Alert>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              {drafts.length > 0 && <Alert variant="warning">Quedan {drafts.length} liquidaciones en borrador sin aprobar: vuelve al paso anterior para aprobarlas.</Alert>}
              {approved.length > 0 ? (
                <>
                  <p className="text-sm text-neutral-700">
                    Marca como pagadas las liquidaciones aprobadas cuando hayas hecho las transferencias. Se registra la salida desde el banco y los vendedores
                    reciben un aviso. Puedes dejar el pago para después y retomarlo desde aquí.
                  </p>
                  <div className="rounded-md bg-neutral-50 p-4 text-sm">
                    <p>
                      <span className="font-semibold">{approved.length}</span> liquidaciones por <span className="font-semibold">{money(sum(approved))}</span>
                    </p>
                    <p className="mt-1 text-neutral-600">Débito 2.1.02 Comisiones por Pagar · Crédito 1.1.03 Banco</p>
                  </div>
                  <TextField label="Referencia del pago (opcional)" value={reference} onChange={(e) => setReference(e.target.value)} />
                  <Button type="button" variant="primary" size="sm" onClick={payAll} disabled={busy}>
                    Marcar {approved.length} como pagadas
                  </Button>
                </>
              ) : (
                paid.length > 0 && <Alert variant="success">Cierre completo: {paid.length} liquidaciones pagadas por {money(sum(paid))}.</Alert>
              )}
            </div>
          )}
        </div>
      </Stepper>
    </Dialog>
  );
}
