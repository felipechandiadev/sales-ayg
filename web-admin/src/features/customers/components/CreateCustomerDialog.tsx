'use client';

import { useState, useEffect } from 'react';
import { createCustomer } from '../actions/customers.action';
import { useCommunes } from '../hooks/useCommunes';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import type { CreateCustomerDTO, PersonType, DocumentType } from '../types/customer.types';
import { logger } from '@/shared/utils/logger';

interface CreateCustomerDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (row: any) => void;
}

const REGIONS = [
  { display: 'Región de Arica y Parinacota', value: 'Arica y Parinacota' },
  { display: 'Región de Tarapacá', value: 'Tarapacá' },
  { display: 'Región de Antofagasta', value: 'Antofagasta' },
  { display: 'Región de Atacama', value: 'Atacama' },
  { display: 'Región de Coquimbo', value: 'Coquimbo' },
  { display: 'Región de Valparaíso', value: 'Valparaíso' },
  { display: 'Región del Libertador General Bernardo O´Higgins', value: "O'Higgins" },
  { display: 'Región del Maule', value: 'Maule' },
  { display: 'Región de Ñuble', value: 'Ñuble' },
  { display: 'Región del Biobío', value: 'Biobío' },
  { display: 'Región de La Araucanía', value: 'La Araucanía' },
  { display: 'Región de Los Ríos', value: 'Los Ríos' },
  { display: 'Región de Los Lagos', value: 'Los Lagos' },
  { display: 'Región de Aysén del General Carlos Ibáñez del Campo', value: 'Aysén' },
  { display: 'Región de Magallanes y de la Antártica Chilena', value: 'Magallanes' },
  { display: 'Región Metropolitana de Santiago', value: 'Metropolitana de Santiago' },
];

export default function CreateCustomerDialog({ open, onClose, onCreated }: CreateCustomerDialogProps) {
  // Tipo de persona
  const [personType, setPersonType] = useState<PersonType>('NATURAL');
  const [documentType, setDocumentType] = useState<DocumentType>('RUN');

  // Campos para persona natural
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  // Campos para empresa
  const [businessName, setBusinessName] = useState('');

  // Campos comunes
  const [documentNumber, setDocumentNumber] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [region, setRegion] = useState('');
  const [commune, setCommune] = useState('');

  // Campos del customer
  const [creditLimit, setCreditLimit] = useState('0');
  const [paymentTermsDays, setPaymentTermsDays] = useState('30');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Hook para obtener comunas según la región
  const { communes, isLoading: loadingCommunes } = useCommunes(region || null);

  const resetForm = () => {
    setPersonType('NATURAL');
    setDocumentType('RUN');
    setFirstName('');
    setLastName('');
    setBusinessName('');
    setDocumentNumber('');
    setEmail('');
    setPhone('');
    setAddress('');
    setRegion('');
    setCommune('');
    setCreditLimit('0');
    setPaymentTermsDays('30');
    setError(null);
    setIsLoading(false);
  };

  useEffect(() => {
    if (!open) resetForm();
  }, [open]);

  // Cambiar documento default según tipo
  useEffect(() => {
    if (personType === 'NATURAL') {
      setDocumentType('RUN');
      // Clear business fields
      setBusinessName('');
    } else {
      setDocumentType('RUT');
      // Clear person fields
      setFirstName('');
      setLastName('');
    }
  }, [personType]);

  // Limpiar commune cuando región cambia
  useEffect(() => {
    setCommune('');
  }, [region]);

  const validateForm = (): boolean => {
    if (personType === 'NATURAL') {
      const trimmedFirstName = firstName.trim();
      const trimmedLastName = lastName.trim();
      
      if (!trimmedFirstName || !trimmedLastName) {
        setError('Nombre y apellido son requeridos para personas naturales');
        return false;
      }
      
      if (trimmedFirstName.length > 100) {
        setError('Nombre no puede exceder 100 caracteres');
        return false;
      }
      
      if (trimmedLastName.length > 100) {
        setError('Apellido no puede exceder 100 caracteres');
        return false;
      }
    }
    
    if (personType === 'COMPANY' && !businessName.trim()) {
      setError('Nombre de empresa es requerido');
      return false;
    }
    
    if (!documentNumber.trim()) {
      setError(`${documentType} es requerido`);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      // Build payload - only include fields with actual values
      const customerData: any = {
        documentType,
        documentNumber: documentNumber.trim(),
        creditLimit: parseFloat(creditLimit) || 0,
        paymentTermsDays: parseInt(paymentTermsDays) || 30,
      };

      // Add person-specific fields ONLY based on type
      // CRITICAL: NEVER add firstName/lastName if personType is COMPANY
      if (personType === 'NATURAL') {
        const trimmedFirstName = firstName.trim();
        const trimmedLastName = lastName.trim();
        
        if (trimmedFirstName) {
          customerData.firstName = trimmedFirstName;
        }
        if (trimmedLastName) {
          customerData.lastName = trimmedLastName;
        }
      } else if (personType === 'COMPANY') {
        // COMPANY: ADD ONLY businessName - NEVER add firstName or lastName
        const trimmedBusinessName = businessName.trim();
        if (trimmedBusinessName) {
          customerData.businessName = trimmedBusinessName;
        }
        // Explicitly DON'T add firstName, lastName to customerData for COMPANY
      }

      // Add optional fields only if they have values
      if (email?.trim()) customerData.email = email.trim();
      if (phone?.trim()) customerData.phone = phone.trim();
      if (address?.trim()) customerData.address = address.trim();
      
      if (region) {
        customerData.region = REGIONS.find(r => r.display === region)?.value || region;
      }
      if (commune?.trim()) {
        customerData.commune = commune.trim();
      }

      // SAFETY CHECK: For COMPANY, ENSURE firstName and lastName are NEVER in the payload
      if (personType === 'COMPANY') {
        delete customerData.firstName;
        delete customerData.lastName;
      }

      logger.debug('[CreateCustomerDialog] Final payload:', JSON.stringify(customerData, null, 2));

      const newCustomer = await createCustomer(customerData);
      onCreated?.(newCustomer);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Crear Cliente</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-6">
          {/* Tipo de persona */}
          <div className="border-b pb-4">
            <label className="block text-sm font-medium text-foreground mb-2">Tipo de Cliente</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="NATURAL"
                  checked={personType === 'NATURAL'}
                  onChange={(e) => setPersonType(e.target.value as PersonType)}
                  className="w-4 h-4"
                />
                <span className="text-sm">Persona Natural</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="COMPANY"
                  checked={personType === 'COMPANY'}
                  onChange={(e) => setPersonType(e.target.value as PersonType)}
                  className="w-4 h-4"
                />
                <span className="text-sm">Empresa</span>
              </label>
            </div>
          </div>

          {/* Datos específicos según tipo */}
          <div className="grid grid-cols-2 gap-4">
            {personType === 'NATURAL' ? (
              <>
                <TextField
                  label="Nombre"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
                <TextField
                  label="Apellido"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </>
            ) : (
              <div className="col-span-2">
                <TextField
                  label="Nombre de Empresa"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>
            )}
          </div>

          {/* Documento */}
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Tipo de Documento"
              value={documentType}
              onChange={(value) => setDocumentType(value as DocumentType)}
              options={
                personType === 'NATURAL'
                  ? [
                      { id: 'RUN', label: 'RUN' },
                      { id: 'PASSPORT', label: 'Pasaporte' },
                      { id: 'OTHER', label: 'Otro' },
                    ]
                  : [
                      { id: 'RUT', label: 'RUT' },
                      { id: 'OTHER', label: 'Otro' },
                    ]
              }
            />
            <TextField
              label={documentType}
              type={documentType === 'RUN' || documentType === 'RUT' ? 'dni' : 'text'}
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              required
            />
          </div>

          {/* Datos de contacto */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium text-foreground mb-4">Información de Contacto</h3>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <TextField
                label="Teléfono"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="mt-4">
              <TextField
                label="Dirección"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <Select
                label="Región"
                value={region}
                onChange={(value) => setRegion(value as string)}
                options={REGIONS.map((r) => ({ id: r.display, label: r.display }))}
                placeholder="Selecciona una región"
              />
              <Select
                label="Comuna"
                value={commune}
                onChange={(value) => setCommune(value as string)}
                options={communes}
                placeholder={loadingCommunes ? "Cargando comunas..." : "Selecciona una comuna"}
                disabled={!region || loadingCommunes}
              />
            </div>
          </div>

          {/* Datos de cliente */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium text-foreground mb-4">Datos de Crédito</h3>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Límite de Crédito"
                type="number"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                placeholder="Ej: 50000"
              />
              <TextField
                label="Plazo de Pago (días)"
                type="number"
                value={paymentTermsDays}
                onChange={(e) => setPaymentTermsDays(e.target.value)}
                placeholder="Ej: 30"
              />
            </div>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          <div className="flex gap-3 pt-4 justify-between border-t">
            <Button type="button" variant="outlined" onClick={onClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isLoading}>
              {isLoading ? 'Guardando...' : 'Crear Cliente'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
