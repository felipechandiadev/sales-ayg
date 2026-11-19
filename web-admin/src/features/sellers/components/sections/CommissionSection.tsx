'use client';

import { useState } from 'react';
import { Badge } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import type { SellerDetail } from '../../types/seller-detail.types';
import type { UpdateSellerCommissionDTO } from '../../types/seller.types';
import UpdateSellerCommissionDialog from '../UpdateSellerCommissionDialog';
import { sellersService } from '../../services/sellers.service';

interface CommissionSectionProps {
  seller: SellerDetail | null;
  onUpdate?: () => void;
}

const COMMISSION_TYPE_MAP: Record<string, string> = {
  SALES: 'Por Ventas',
  COLLECTION: 'Por Cobranza',
};

const COMMISSION_TYPE_COLOR: Record<string, 'primary' | 'secondary' | 'success' | 'warning'> = {
  SALES: 'primary',
  COLLECTION: 'secondary',
};

export function CommissionSection({ seller, onUpdate }: CommissionSectionProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  if (!seller) return null;

  const commissionPercentage = typeof seller.commissionPercentage === 'number' ? seller.commissionPercentage : 0;
  const commissionType = seller.commissionType || 'SALES';
  const history = (seller.commissionHistory || [])
    .map(entry => ({
      ...entry,
      oldCommission: typeof entry.oldCommission === 'number' ? entry.oldCommission : 0,
      newCommission: typeof entry.newCommission === 'number' ? entry.newCommission : 0,
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleUpdateCommission = async (sellerId: string, data: UpdateSellerCommissionDTO) => {
    setIsPending(true);
    try {
      await sellersService.updateSellerCommission(sellerId, {
        commissionType: data.commissionType,
        commissionPercentage: data.commissionPercentage,
        reason: data.reason,
      });
      setIsDialogOpen(false);
      await onUpdate?.();
    } catch (error) {
      console.error('Error updating commission:', error);
      throw error;
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tarjeta: Comisión Actual */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">Comisión Actual</h3>
          <IconButton
            icon="Pencil" ariaLabel="Editar comisión"
            variant="basic"
            onClick={() => setIsDialogOpen(true)}
            disabled={isPending}
            title="Editar comisión"
          />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600">Porcentaje</p>
              <p className="text-2xl font-bold text-primary mt-1">
                {commissionPercentage.toFixed(2)}%
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-neutral-600 uppercase">Tipo de comisión</p>
              <Badge 
                variant={COMMISSION_TYPE_COLOR[commissionType] || 'primary'}
                className="mt-1"
              >
                {COMMISSION_TYPE_MAP[commissionType] || commissionType}
              </Badge>
            </div>
          </div>
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs text-neutral-600 uppercase">Última actualización</p>
            <p className="text-sm font-medium text-foreground mt-1">
              {new Date(seller.updatedAt).toLocaleDateString('es-CL')}
            </p>
          </div>
        </div>
      </div>

      {/* Tarjeta: Historial */}
      {history.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-foreground mb-4">Historial de Cambios</h3>
          <div className="space-y-2">
            {history.map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {entry.oldCommissionType && entry.newCommissionType
                      ? `${COMMISSION_TYPE_MAP[entry.oldCommissionType]} ${entry.oldCommission.toFixed(2)}% → ${COMMISSION_TYPE_MAP[entry.newCommissionType]} ${entry.newCommission.toFixed(2)}%`
                      : entry.oldCommissionType
                      ? `${COMMISSION_TYPE_MAP[entry.oldCommissionType]} ${entry.oldCommission.toFixed(2)}% → ${entry.newCommission.toFixed(2)}%`
                      : entry.newCommissionType
                      ? `${entry.oldCommission.toFixed(2)}% → ${COMMISSION_TYPE_MAP[entry.newCommissionType]} ${entry.newCommission.toFixed(2)}%`
                      : `${entry.oldCommission.toFixed(2)}% → ${entry.newCommission.toFixed(2)}%`
                    }
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {new Date(entry.date).toLocaleDateString('es-CL', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    {new Date(entry.date).toLocaleTimeString('es-CL', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  {(entry.oldPlanName !== undefined || entry.newPlanName !== undefined) && (
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Plan: {entry.oldPlanName ?? 'sin plan'} → {entry.newPlanName ?? 'sin plan'}
                    </p>
                  )}
                  {(entry.changedByName || entry.reason) && (
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {entry.changedByName ? `Por ${entry.changedByName}` : ''}
                      {entry.changedByName && entry.reason ? ' · ' : ''}
                      {entry.reason ? `Motivo: ${entry.reason}` : ''}
                    </p>
                  )}
                </div>
                <span className={`font-medium text-sm ${
                  entry.newCommission > entry.oldCommission
                    ? 'text-green-600'
                    : entry.newCommission < entry.oldCommission
                    ? 'text-orange-600'
                    : 'text-gray-600'
                }`}>
                  {entry.newCommission > entry.oldCommission ? '+' : entry.newCommission < entry.oldCommission ? '-' : ''}
                  {Math.abs(entry.newCommission - entry.oldCommission).toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {history.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-sm text-neutral-500">No hay historial de cambios de comisión</p>
        </div>
      )}

      {/* Edit Commission Dialog */}
      {seller && (
        <UpdateSellerCommissionDialog
          open={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          seller={seller}
          onSubmit={handleUpdateCommission}
        />
      )}
    </div>
  );
}
