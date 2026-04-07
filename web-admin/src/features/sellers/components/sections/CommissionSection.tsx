'use client';

import { useState } from 'react';
import Badge from '@/shared/components/ui/Badge/Badge';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import type { SellerDetail } from '../../types/seller-detail.types';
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

  console.log('[CommissionSection] RENDERING - seller recibido:', seller);
  console.log('[CommissionSection] RENDERING - commissionType:', seller.commissionType);
  console.log('[CommissionSection] RENDERING - commissionPercentage:', seller.commissionPercentage);

  const commissionPercentage = typeof seller.commissionPercentage === 'number' ? seller.commissionPercentage : 0;
  const commissionType = seller.commissionType || 'SALES';
  const history = (seller.commissionHistory || []).map(entry => ({
    ...entry,
    oldCommission: typeof entry.oldCommission === 'number' ? entry.oldCommission : 0,
    newCommission: typeof entry.newCommission === 'number' ? entry.newCommission : 0,
  }));

  const handleUpdateCommission = async (sellerId: string, data: { commissionType?: string; commissionPercentage?: number }) => {
    setIsPending(true);
    console.log('[CommissionSection] handleUpdateCommission - Iniciando...');
    console.log('[CommissionSection] sellerId:', sellerId);
    console.log('[CommissionSection] data:', data);
    
    try {
      console.log('[CommissionSection] Llamando sellersService.updateSellerCommission...');
      const response = await sellersService.updateSellerCommission(sellerId, {
        commissionType: data.commissionType as any,
        commissionPercentage: data.commissionPercentage,
      });
      console.log('[CommissionSection] Response de updateSellerCommission:', response);
      
      setIsDialogOpen(false);
      console.log('[CommissionSection] Dialog cerrado');
      
      console.log('[CommissionSection] Llamando onUpdate...');
      await onUpdate?.();
      console.log('[CommissionSection] onUpdate completado');
    } catch (error) {
      console.error('[CommissionSection] Error updating commission:', error);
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
            icon="edit"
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
                      : entry.oldCommissionType || entry.newCommissionType
                      ? `${COMMISSION_TYPE_MAP[entry.oldCommissionType || entry.newCommissionType]} ${entry.oldCommission.toFixed(2)}% → ${COMMISSION_TYPE_MAP[entry.newCommissionType || entry.oldCommissionType]} ${entry.newCommission.toFixed(2)}%`
                      : `${entry.oldCommission.toFixed(2)}% → ${entry.newCommission.toFixed(2)}%`
                    }
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {new Date(entry.date).toLocaleDateString('es-CL', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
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
