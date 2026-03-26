'use client';

import { useState } from 'react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import type { PersonData, UpdatePersonalInfoDTO } from '../types/seller-detail.types';

interface EditSellerPersonalInfoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UpdatePersonalInfoDTO) => Promise<void>;
  person?: PersonData;
  isPending?: boolean;
}

const DOCUMENT_TYPES = [
  { id: 'RUN', label: 'RUN' },
  { id: 'RUT', label: 'RUT' },
  { id: 'PASSPORT', label: 'Pasaporte' },
  { id: 'OTHER', label: 'Otro' },
];

const REGIONS = [
  { id: 'Arica y Parinacota', label: 'Arica y Parinacota' },
  { id: 'Tarapacá', label: 'Tarapacá' },
  { id: 'Antofagasta', label: 'Antofagasta' },
  { id: 'Atacama', label: 'Atacama' },
  { id: 'Coquimbo', label: 'Coquimbo' },
  { id: 'Valparaíso', label: 'Valparaíso' },
  { id: 'Metropolitana', label: 'Metropolitana' },
  { id: 'O\'Higgins', label: 'O\'Higgins' },
  { id: 'Maule', label: 'Maule' },
  { id: 'Ñuble', label: 'Ñuble' },
  { id: 'Biobío', label: 'Biobío' },
  { id: 'Araucanía', label: 'Araucanía' },
  { id: 'Los Ríos', label: 'Los Ríos' },
  { id: 'Los Lagos', label: 'Los Lagos' },
  { id: 'Aysén', label: 'Aysén' },
  { id: 'Magallanes', label: 'Magallanes' },
];

export function EditSellerPersonalInfoDialog({
  isOpen,
  onClose,
  onSubmit,
  person,
  isPending = false,
}: EditSellerPersonalInfoDialogProps) {
  const [formData, setFormData] = useState<UpdatePersonalInfoDTO>({
    firstName: person?.firstName || '',
    lastName: person?.lastName || '',
    email: person?.email || '',
    phoneNumber: person?.phoneNumber || '',
    documentType: (person?.documentType || undefined) as any,
    documentNumber: person?.documentNumber || '',
    address: person?.address || '',
    region: person?.region || '',
    commune: person?.commune || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName?.trim()) newErrors.firstName = 'El nombre es requerido';
    if (!formData.lastName?.trim()) newErrors.lastName = 'El apellido es requerido';
    if (!formData.email?.trim()) {
      newErrors.email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await onSubmit(formData);
      handleClose();
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleClose = () => {
    setFormData({
      firstName: person?.firstName || '',
      lastName: person?.lastName || '',
      email: person?.email || '',
      phoneNumber: person?.phoneNumber || '',
      documentType: (person?.documentType || undefined) as any,
      documentNumber: person?.documentNumber || '',
      address: person?.address || '',
      region: person?.region || '',
      commune: person?.commune || '',
    });
    setErrors({});
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      title="Editar Información Personal"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Nombres */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <TextField
              label="Nombre"
              value={formData.firstName || ''}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, firstName: e.target.value }));
                if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: '' }));
              }}
              placeholder="Juan"
            />
            {errors.firstName && (
              <p className="text-xs text-red-600 mt-1">{errors.firstName}</p>
            )}
          </div>

          <div>
            <TextField
              label="Apellido"
              value={formData.lastName || ''}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, lastName: e.target.value }));
                if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: '' }));
              }}
              placeholder="Pérez"
            />
            {errors.lastName && (
              <p className="text-xs text-red-600 mt-1">{errors.lastName}</p>
            )}
          </div>
        </div>

        {/* Email y Teléfono */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <TextField
              label="Email"
              type="email"
              value={formData.email || ''}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, email: e.target.value }));
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="juan@example.com"
            />
            {errors.email && (
              <p className="text-xs text-red-600 mt-1">{errors.email}</p>
            )}
          </div>

          <div>
            <TextField
              label="Teléfono"
              value={formData.phoneNumber || ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, phoneNumber: e.target.value }))
              }
              placeholder="+56 9 1234 5678"
            />
          </div>
        </div>

        {/* Documento */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Tipo de Documento
            </label>
            <Select
              options={DOCUMENT_TYPES}
              value={formData.documentType || ''}
              onChange={(value) => {
                setFormData((prev) => ({ ...prev, documentType: String(value) as any }));
              }}
              placeholder="Selecciona tipo de documento"
            />
          </div>

          <div>
            <TextField
              label="Número de Documento"
              value={formData.documentNumber || ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, documentNumber: e.target.value }))
              }
              placeholder="12345678-9"
            />
          </div>
        </div>

        {/* Ubicación */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Región
          </label>
          <Select
            options={REGIONS}
            value={formData.region || ''}
            onChange={(value) => {
              setFormData((prev) => ({ ...prev, region: String(value) }));
            }}
            placeholder="Selecciona región"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <TextField
              label="Comuna"
              value={formData.commune || ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, commune: e.target.value }))
              }
              placeholder="Ej: Santiago"
            />
          </div>

          <div>
            <TextField
              label="Dirección"
              value={formData.address || ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, address: e.target.value }))
              }
              placeholder="Calle y número"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outlined" onClick={handleClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending} loading={isPending}>
            Guardar Cambios
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
