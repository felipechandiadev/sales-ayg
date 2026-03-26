'use client';

import { useState } from 'react';
import { Mail, Phone, Globe, MapPin, Building, Edit2, Save, X } from 'lucide-react';
import type { Company, UpdateCompanyDTO } from '../types/company.types';
import { Button } from '@/shared/components/ui/Button/Button';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import { updateCompanyAction } from '../actions/company.action';
import { companyService } from '../services/company.service';

interface CompanyInfoSectionProps {
  company: Company;
}

export function CompanyInfoSection({ company }: CompanyInfoSectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<UpdateCompanyDTO>({
    razonSocial: company.razonSocial,
    direccion: company.direccion,
    telefonoCorporativo: company.telefonoCorporativo,
    correoElectronico: company.correoElectronico,
    sitioWeb: company.sitioWeb,
    tipoEmpresa: company.tipoEmpresa,
    actividadEconomica: company.actividadEconomica,
  });

  const handleChange = (field: keyof UpdateCompanyDTO, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateCompanyAction(company.id, formData);
      setIsEditing(false);
      // Aquí podrías revalidar o refrescar los datos
    } catch (error) {
      console.error('Error al guardar:', error);
      alert('Error al guardar los cambios');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sección de Información General */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-neutral-900 flex items-center gap-2">
            <Building className="w-5 h-5 text-primary" />
            Información General
          </h2>
          {!isEditing && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <span className="inline-flex items-center gap-1">
                <Edit2 className="w-4 h-4" />
                Editar
              </span>
            </Button>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4">
            <TextField
              label="Razón Social"
              value={formData.razonSocial || ''}
              onChange={(e) => handleChange('razonSocial', e.target.value)}
              disabled={isSaving}
            />
            <TextField
              label="Tipo de Empresa"
              value={formData.tipoEmpresa || ''}
              onChange={(e) => handleChange('tipoEmpresa', e.target.value)}
              disabled={isSaving}
            />
            <TextField
              label="Actividad Económica"
              value={formData.actividadEconomica || ''}
              onChange={(e) => handleChange('actividadEconomica', e.target.value)}
              disabled={isSaving}
            />
            <TextField
              label="RUT"
              value={companyService.formatRUT(company.rut)}
              disabled
              onChange={() => {}}
            />
            <p className="text-xs text-neutral-500 mt-1">No se puede modificar el RUT</p>

            <div className="flex gap-2 pt-4">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
              >
                <span className="inline-flex items-center gap-1">
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
              >
                <span className="inline-flex items-center gap-1">
                  <X className="w-4 h-4" />
                  Cancelar
                </span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-medium text-neutral-500 uppercase">Razón Social</label>
              <p className="text-sm text-neutral-900 mt-1">{company.razonSocial}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-500 uppercase">RUT</label>
              <p className="text-sm text-neutral-900 mt-1">{companyService.formatRUT(company.rut)}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-500 uppercase">Tipo de Empresa</label>
              <p className="text-sm text-neutral-900 mt-1">{company.tipoEmpresa || '-'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-500 uppercase">Actividad Económica</label>
              <p className="text-sm text-neutral-900 mt-1">{company.actividadEconomica || '-'}</p>
            </div>
          </div>
        )}
      </div>

      {/* Sección de Contacto */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-neutral-900 mb-4 flex items-center gap-2">
          <Phone className="w-5 h-5 text-primary" />
          Contacto
        </h2>

        {isEditing ? (
          <div className="space-y-4">
            <TextField
              label="Teléfono Corporativo"
              value={formData.telefonoCorporativo || ''}
              onChange={(e) => handleChange('telefonoCorporativo', e.target.value)}
              type="tel"
              disabled={isSaving}
            />
            <TextField
              label="Correo Electrónico"
              value={formData.correoElectronico || ''}
              onChange={(e) => handleChange('correoElectronico', e.target.value)}
              type="email"
              disabled={isSaving}
            />
            <TextField
              label="Sitio Web"
              value={formData.sitioWeb || ''}
              onChange={(e) => handleChange('sitioWeb', e.target.value)}
              type="url"
              disabled={isSaving}
            />
          </div>
        ) : (
          <div className="space-y-3">
            {company.telefonoCorporativo && (
              <div className="flex items-center gap-3 text-neutral-700">
                <Phone className="w-4 h-4 text-neutral-400" />
                <a href={`tel:${company.telefonoCorporativo}`} className="text-primary hover:underline">
                  {company.telefonoCorporativo}
                </a>
              </div>
            )}
            {company.correoElectronico && (
              <div className="flex items-center gap-3 text-neutral-700">
                <Mail className="w-4 h-4 text-neutral-400" />
                <a href={`mailto:${company.correoElectronico}`} className="text-primary hover:underline">
                  {company.correoElectronico}
                </a>
              </div>
            )}
            {company.sitioWeb && (
              <div className="flex items-center gap-3 text-neutral-700">
                <Globe className="w-4 h-4 text-neutral-400" />
                <a href={`https://${company.sitioWeb}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {company.sitioWeb}
                </a>
              </div>
            )}
            {!company.telefonoCorporativo && !company.correoElectronico && !company.sitioWeb && (
              <p className="text-neutral-500 text-sm">Sin información de contacto registrada</p>
            )}
          </div>
        )}
      </div>

      {/* Sección de Dirección */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-neutral-900 mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" />
          Dirección
        </h2>

        {isEditing ? (
          <div className="space-y-4">
            <TextField
              label="Dirección"
              value={formData.direccion || ''}
              onChange={(e) => handleChange('direccion', e.target.value)}
              disabled={isSaving}
            />
          </div>
        ) : (
          <p className="text-sm text-neutral-900">{company.direccion || 'No registrada'}</p>
        )}
      </div>
    </div>
  );
}
