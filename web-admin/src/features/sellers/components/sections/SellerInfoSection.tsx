'use client';

import { useState } from 'react';
import { IconButton } from '@felipechandiadev/ui';
import type { SellerDetail, UpdatePersonalInfoDTO } from '../../types/seller-detail.types';
import { sellersService } from '../../services/sellers.service';
import { EditSellerPersonalInfoDialog } from '../EditSellerPersonalInfoDialog';

interface SellerInfoSectionProps {
  seller: SellerDetail | null;
  onUpdate?: () => void;
}

interface InfoFieldProps {
  label: string;
  value: string | undefined;
}

function InfoField({ label, value }: InfoFieldProps) {
  return (
    <div>
      <label className="text-xs font-semibold text-neutral-600 uppercase tracking-wide block mb-1">
        {label}
      </label>
      <p className="text-sm text-foreground">
        {value || <span className="text-neutral-400">No disponible</span>}
      </p>
    </div>
  );
}

export function SellerInfoSection({ seller, onUpdate }: SellerInfoSectionProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  if (!seller) return null;

  const displayName = seller.person?.firstName
    ? `${seller.person.firstName} ${seller.person.lastName || ''}`.trim()
    : seller.person?.businessName || seller.user?.userName || '-';

  const handleEditSubmit = async (data: UpdatePersonalInfoDTO) => {
    if (!seller.person?.id) return;

    setIsPending(true);
    try {
      await sellersService.updateSellerPersonalInfo(seller.person.id, data);
      setIsEditDialogOpen(false);
      onUpdate?.();
    } catch (error) {
      console.error('Error updating personal info:', error);
      alert('Error al actualizar la información personal');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Card 1: Información Personal */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Información Personal</h3>
          <IconButton
            icon="Pencil" ariaLabel="Editar datos del vendedor"
            variant="basic"
            onClick={() => setIsEditDialogOpen(true)}
            disabled={isPending}
            title="Editar información personal"
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoField label="Nombre Completo" value={displayName} />
          <InfoField label="Usuario de Sistema" value={seller.user?.userName} />
          <InfoField label="Email" value={seller.user?.mail} />
          <InfoField label="Teléfono" value={seller.person?.phoneNumber} />
          <InfoField label="Tipo de Documento" value={seller.person?.documentType} />
          <InfoField label="Número de Documento" value={seller.person?.documentNumber} />
        </div>
      </div>

      {/* Card 2: Información del Sistema */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-4">Información del Sistema</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoField
            label="Fecha de Creación"
            value={new Date(seller.createdAt).toLocaleDateString('es-CL')}
          />
          <InfoField
            label="ID del Vendedor"
            value={seller.id.slice(0, 16)}
          />
        </div>
      </div>

      {/* Edit Dialog */}
      <EditSellerPersonalInfoDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onSubmit={handleEditSubmit}
        person={seller.person}
        isPending={isPending}
      />
    </div>
  );
}
