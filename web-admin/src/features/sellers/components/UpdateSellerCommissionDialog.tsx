"use client";

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Dialog, Select, Stepper, TextField } from '@felipechandiadev/ui';
import { WizardFooter } from '@/shared/components/ui/Wizard/WizardFooter';
import { simulateCommissionAction, type SimulationResult } from '@/features/commission-dashboard/actions/commission-dashboard.actions';
import type { Seller, UpdateSellerCommissionDTO } from '../types/seller.types';
import { sellersService } from '../services/sellers.service';

interface UpdateSellerCommissionDialogProps {
  open: boolean;
  onClose: () => void;
  seller: Seller;
  onSubmit: (sellerId: string, data: UpdateSellerCommissionDTO) => Promise<void>;
}

const NO_PLAN = 'NONE';

const COMMISSION_TYPE_OPTIONS = [
  { id: 'SALES', label: 'Ventas' },
  { id: 'COLLECTION', label: 'Cobranza' },
];

const TYPE_LABEL: Record<string, string> = { SALES: 'Ventas', COLLECTION: 'Cobranza' };

const STEPS = [
  { id: 'cambio', title: 'Qué cambiar', description: 'Tipo, porcentaje o plan' },
  { id: 'impacto', title: 'Impacto', description: 'Cuánto cambia este mes' },
  { id: 'confirmar', title: 'Confirmar', description: 'Motivo y guardado' },
];

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;
const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`;

/** Returns true if the seller already changed their commission TYPE this calendar month */
function hasTypeChangeThisMonth(seller: Seller): boolean {
  const now = new Date();
  return (seller.commissionHistory || []).some((entry) => {
    if (!entry.oldCommissionType || !entry.newCommissionType) return false;
    if (entry.oldCommissionType === entry.newCommissionType) return false;
    const entryDate = new Date(entry.date);
    return entryDate.getFullYear() === now.getFullYear() && entryDate.getMonth() === now.getMonth();
  });
}

/**
 * Cambio de comisión de un vendedor en tres pasos: qué cambiar → cuánto impacta este mes → motivo y confirmación.
 * El paso de impacto usa el simulador, que calcula con el mismo motor que los pagos reales, para que el
 * administrador vea lo que cuesta el cambio antes de guardarlo.
 */
export default function UpdateSellerCommissionDialog({ open, onClose, seller, onSubmit }: UpdateSellerCommissionDialogProps) {
  const [step, setStep] = useState(0);
  const [commissionType, setCommissionType] = useState<string | number | null>(seller.commissionType || 'SALES');
  const [commission, setCommission] = useState('0');
  const [planId, setPlanId] = useState<string | number | null>(seller.commissionPlanId ?? NO_PLAN);
  const [reason, setReason] = useState('');
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const typeChangeLocked = hasTypeChangeThisMonth(seller);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setCommissionType(seller.commissionType || 'SALES');
    setCommission(String(seller.commissionPercentage ?? 0));
    setPlanId(seller.commissionPlanId ?? NO_PLAN);
    setReason('');
    setSimulation(null);
    setError(null);
    setBusy(false);
  }, [open, seller.commissionPercentage, seller.commissionType, seller.commissionPlanId]);

  const { data: plans = [] } = useQuery({
    queryKey: ['commission-plans'],
    queryFn: () => sellersService.getCommissionPlans(),
    enabled: open,
  });
  const planOptions = [{ id: NO_PLAN, label: 'Sin plan (porcentaje plano)' }, ...plans.map((p) => ({ id: p.id, label: p.name }))];

  const parsedPercentage = Number(commission.replace(',', '.').trim());
  const percentageValid = commission.trim() !== '' && !Number.isNaN(parsedPercentage) && parsedPercentage >= 0 && parsedPercentage <= 100;
  const newPercentage = percentageValid ? Number(parsedPercentage.toFixed(2)) : seller.commissionPercentage;

  const newPlanId = planId === NO_PLAN ? null : String(planId);
  const typeChanged = commissionType !== seller.commissionType;
  const percentageChanged = percentageValid && newPercentage !== Number(seller.commissionPercentage);
  const planChanged = newPlanId !== (seller.commissionPlanId ?? null);
  const hasChanges = typeChanged || percentageChanged || planChanged;

  const planName = (id: string | null) => (id ? plans.find((p) => p.id === id)?.name ?? 'Plan' : 'Sin plan');

  /** Resumen de lo que cambia, para el último paso. */
  const summary = useMemo(() => {
    const lines: string[] = [];
    if (typeChanged) lines.push(`Tipo: ${TYPE_LABEL[seller.commissionType]} → ${TYPE_LABEL[String(commissionType)]}`);
    if (percentageChanged) lines.push(`Porcentaje: ${Number(seller.commissionPercentage)}% → ${newPercentage}%`);
    if (planChanged) lines.push(`Plan: ${planName(seller.commissionPlanId ?? null)} → ${planName(newPlanId)}`);
    return lines;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeChanged, percentageChanged, planChanged, commissionType, newPercentage, newPlanId, plans, seller]);

  const simulate = async () => {
    setBusy(true);
    setError(null);
    try {
      setSimulation(
        await simulateCommissionAction({
          sellerId: seller.id,
          ...(typeChanged ? { commissionType: commissionType as 'SALES' | 'COLLECTION' } : {}),
          ...(percentageChanged ? { commissionPercentage: newPercentage } : {}),
          ...(planChanged ? { commissionPlanId: newPlanId } : {}),
        }),
      );
      setStep(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo calcular el impacto');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setError(null);
    if (reason.trim().length < 3) {
      setError('Indica el motivo del cambio (mínimo 3 caracteres).');
      return;
    }
    setBusy(true);
    try {
      await onSubmit(seller.id, {
        commissionType: commissionType as 'SALES' | 'COLLECTION',
        commissionPercentage: newPercentage,
        reason: reason.trim(),
        ...(planChanged ? { commissionPlanId: newPlanId } : {}),
      });
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo actualizar la comisión.');
    } finally {
      setBusy(false);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 0) {
      if (!percentageValid) {
        setError('El porcentaje debe ser un número entre 0 y 100.');
        return;
      }
      if (typeChanged && typeChangeLocked) {
        setError('El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje.');
        return;
      }
      void simulate();
    } else if (step === 1) {
      setStep(2);
    } else {
      void save();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Editar comisión" size="lg" hideActions>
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
            nextDisabled={step === 0 && !hasChanges}
            onCancel={onClose}
            onBack={() => setStep(Math.max(0, step - 1))}
            onNext={handleNext}
            nextLabel={step === 0 ? 'Ver impacto' : 'Siguiente'}
            finishLabel="Guardar cambio"
          />
        }
      >
        <div className="space-y-4 py-2">
          {error && <Alert variant="error">{error}</Alert>}

          {step === 0 && (
            <div className="space-y-4">
              {typeChangeLocked && (
                <Alert variant="warning">
                  El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje o el plan hasta el próximo mes.
                </Alert>
              )}
              <Select
                label="Tipo de comisión"
                value={commissionType}
                onChange={(id) => setCommissionType(id)}
                options={COMMISSION_TYPE_OPTIONS}
                required
                disabled={typeChangeLocked}
              />
              <TextField label="Comisión (%)" value={commission} onChange={(e) => setCommission(e.target.value)} type="number" min={0} max={100} step="0.01" required />
              <Select label="Plan escalonado" value={planId} onChange={(id) => setPlanId(id)} options={planOptions} />
              {planId !== NO_PLAN && (
                <p className="text-xs text-neutral-500">Con plan, la comisión depende del cumplimiento de la meta del mes. Si el mes no tiene meta, se usa el porcentaje.</p>
              )}
              {!hasChanges && <p className="text-sm text-neutral-500">Cambia al menos uno de los valores para continuar.</p>}
            </div>
          )}

          {step === 1 && simulation && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-700">
                Estimación de la comisión de <span className="font-semibold">{simulation.sellerName}</span> este mes, como si el cambio rigiera desde el día 1 con
                sus ventas y cobros de hoy.
              </p>
              <div className="space-y-2 rounded-md bg-neutral-50 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Comisión con la configuración actual</span>
                  <span className="font-medium">{money(simulation.current.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Comisión con el cambio</span>
                  <span className="font-semibold">{money(simulation.simulated.amount)}</span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-2">
                  <span className="text-neutral-600">Diferencia</span>
                  <span className={`font-semibold ${simulation.delta > 0 ? 'text-red-700' : simulation.delta < 0 ? 'text-emerald-700' : ''}`}>
                    {signed(simulation.delta)}
                    {simulation.deltaPercent !== null ? ` (${simulation.deltaPercent > 0 ? '+' : ''}${simulation.deltaPercent}%)` : ''}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>Comisiones de todos los vendedores este mes</span>
                  <span>
                    {money(simulation.totalCommission.current)} → {money(simulation.totalCommission.simulated)}
                  </span>
                </div>
              </div>
              {simulation.simulated.planName && !simulation.simulated.planApplied && (
                <Alert variant="warning">El plan no se aplicaría este mes porque el vendedor no tiene meta definida: se usaría el porcentaje plano.</Alert>
              )}
              <p className="text-xs text-neutral-500">El cambio real rige desde que lo guardas: lo vendido y cobrado antes conserva la comisión anterior.</p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-md bg-neutral-50 p-4 text-sm">
                <p className="mb-1 font-medium text-neutral-800">Se va a guardar:</p>
                <ul className="list-disc space-y-0.5 pl-5 text-neutral-700">
                  {summary.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {simulation && <p className="mt-2 text-xs text-neutral-500">Impacto estimado este mes: {signed(simulation.delta)}</p>}
              </div>
              <TextField label="Motivo del cambio" value={reason} onChange={(e) => setReason(e.target.value)} required />
              <p className="text-xs text-neutral-500">Queda en el historial con tu nombre y se avisa al vendedor.</p>
            </div>
          )}
        </div>
      </Stepper>
    </Dialog>
  );
}
