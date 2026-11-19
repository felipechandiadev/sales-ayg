"use client";

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog } from '@felipechandiadev/ui';
import { Alert } from '@felipechandiadev/ui';
import { TextField } from '@felipechandiadev/ui';
import { Select } from '@felipechandiadev/ui';
import { Button } from '@felipechandiadev/ui';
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

/** Returns true if the seller already changed their commission TYPE this calendar month */
function hasTypeChangeThisMonth(seller: Seller): boolean {
  const now = new Date();
  return (seller.commissionHistory || []).some((entry) => {
    if (!entry.oldCommissionType || !entry.newCommissionType) return false;
    if (entry.oldCommissionType === entry.newCommissionType) return false;
    const entryDate = new Date(entry.date);
    return (
      entryDate.getFullYear() === now.getFullYear() &&
      entryDate.getMonth() === now.getMonth()
    );
  });
}

export default function UpdateSellerCommissionDialog({
  open,
  onClose,
  seller,
  onSubmit,
}: UpdateSellerCommissionDialogProps) {
  const [commissionType, setCommissionType] = useState<string | number | null>(seller.commissionType || 'SALES');
  const [commission, setCommission] = useState('0');
  const [reason, setReason] = useState('');
  const [planId, setPlanId] = useState<string | number | null>(seller.commissionPlanId ?? NO_PLAN);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const typeChangeLocked = hasTypeChangeThisMonth(seller);

  useEffect(() => {
    if (!open) {
      return;
    }

    setCommissionType(seller.commissionType || 'SALES');
    setCommission(String(seller.commissionPercentage ?? 0));
    setReason('');
    setPlanId(seller.commissionPlanId ?? NO_PLAN);
    setError(null);
    setIsLoading(false);
  }, [open, seller.commissionPercentage, seller.commissionType, seller.commissionPlanId]);

  const { data: plans = [] } = useQuery({
    queryKey: ['commission-plans'],
    queryFn: () => sellersService.getCommissionPlans(),
    enabled: open,
  });
  const planOptions = [{ id: NO_PLAN, label: 'Sin plan (porcentaje plano)' }, ...plans.map((p) => ({ id: p.id, label: p.name }))];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalized = commission.replace(',', '.').trim();
    const parsed = Number(normalized);

    if (Number.isNaN(parsed)) {
      setError('La comisión debe ser un número válido.');
      return;
    }

    if (parsed < 0 || parsed > 100) {
      setError('La comisión debe estar entre 0 y 100.');
      return;
    }

    if (!commissionType) {
      setError('Debes seleccionar un tipo de comisión.');
      return;
    }

    if (reason.trim().length < 3) {
      setError('Indica el motivo del cambio (mínimo 3 caracteres).');
      return;
    }

    // Guard: type change already done this month
    const type = commissionType as 'SALES' | 'COLLECTION';
    if (typeChangeLocked && type !== seller.commissionType) {
      setError('El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje.');
      return;
    }

    const planChanged = (planId === NO_PLAN ? null : planId) !== (seller.commissionPlanId ?? null);

    setIsLoading(true);

    try {
      await onSubmit(seller.id, {
        commissionType: type,
        commissionPercentage: Number(parsed.toFixed(2)),
        reason: reason.trim(),
        ...(planChanged ? { commissionPlanId: planId === NO_PLAN ? null : String(planId) } : {}),
      });
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo actualizar la comisión.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Editar comisión"
      size="sm"
      hideActions
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {typeChangeLocked && (
          <Alert variant="warning">
            El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje hasta el próximo mes.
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

        <TextField
          label="Comisión (%)"
          value={commission}
          onChange={(e) => setCommission(e.target.value)}
          type="number"
          min={0}
          max={100}
          step="0.01"
          required
        />

        <Select
          label="Plan escalonado"
          value={planId}
          onChange={(id) => setPlanId(id)}
          options={planOptions}
        />
        {planId !== NO_PLAN && (
          <p className="text-xs text-neutral-500">
            Con plan, la comisión depende del cumplimiento de la meta del mes. Si el mes no tiene meta, se usa el porcentaje de arriba.
          </p>
        )}

        <TextField
          label="Motivo del cambio"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />

        <p className="text-xs text-neutral-500">
          El cambio rige desde ahora: lo vendido y cobrado antes conserva la comisión anterior.
        </p>

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="outlined"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>

          <Button
            type="submit"
            variant="primary"
            loading={isLoading}
            disabled={isLoading}
          >
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
