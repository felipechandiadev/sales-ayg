'use client';

import { useCallback, useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import AutoComplete, { type Option } from '@/shared/components/ui/AutoComplete/AutoComplete';
import { getAllCustomersAction, type CustomerResult } from '../actions/get-all-customers.action';
import { getCustomerDetailsAction, type CustomerDetails } from '../actions/get-customer-details.action';
import { assignCustomerAction } from '../actions/assign-customer.action';
import { logger } from '@/shared/utils/logger';

interface CustomerOption extends Option {
  email?: string;
  phone?: string;
  assignedSeller?: {
    id: string;
    fullName: string;
  };
}

interface AssignCustomerDialogProps {
  sellerId: string;
  sellerName: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AssignCustomerDialog({
  sellerId: sellerIdProp,
  sellerName,
  onClose,
  onSuccess,
}: AssignCustomerDialogProps) {
  // Use the Seller ID passed as prop directly (it's the ID from sellers table)
  const sellerId = sellerIdProp;

  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  // Cargar todos los clientes al montar el diálogo
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setIsLoadingCustomers(true);
        const allCustomers = await getAllCustomersAction();
        
        const options: CustomerOption[] = allCustomers.map((customer) => ({
          id: customer.id,
          label: customer.name,
          email: customer.email,
          phone: customer.phone,
          assignedSeller: customer.assignedSeller,
        }));
        
        setCustomerOptions(options);
      } catch (err) {
        console.error('Error loading customers:', err);
        setError('Error al cargar clientes');
      } finally {
        setIsLoadingCustomers(false);
      }
    };

    loadCustomers();
  }, []);

  // Cuando se selecciona un cliente, obtener detalles completos
  const handleSelectCustomer = useCallback(async (option: CustomerOption | null) => {
    setSelectedCustomer(option);
    setCustomerDetails(null);
    setError(null);

    if (!option) return;

    try {
      setIsLoadingDetails(true);
      const details = await getCustomerDetailsAction(String(option.id));
      setCustomerDetails(details);
      logger.debug('[Dialog] Full Customer details:', JSON.stringify(details, null, 2));
      logger.debug('[Dialog] assignedSeller:', details.assignedSeller);
      logger.debug('[Dialog] Has assignedSeller:', !!details.assignedSeller);
      if (details.assignedSeller) {
        logger.debug('[Dialog] assignedSeller.id (Seller ID):', details.assignedSeller.id);
      }
    } catch (err) {
      console.error('Error loading customer details:', err);
      setError('Error al cargar detalles del cliente');
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !customerDetails) return;

    setIsAssigning(true);
    setError(null);

    try {
      const result = await assignCustomerAction(String(selectedCustomer.id), sellerId);

      if (result.success) {
        resetForm();
        setTimeout(() => {
          onClose();
          onSuccess?.();
        }, 300);
      } else {
        setError(result.message);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al asignar cliente';
      console.error('Assignment error:', err);
      setError(message);
    } finally {
      setIsAssigning(false);
    }
  };

  const resetForm = () => {
    setSelectedCustomer(null);
    setCustomerDetails(null);
    setCustomerOptions([]);
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // Extraer nombre del vendedor asignado
  const extractSellerName = (seller: any): string => {
    if (!seller) return '';
    
    // Si tiene person con firstName/lastName
    if (seller.person?.firstName || seller.person?.lastName) {
      if (seller.person.businessName) return seller.person.businessName;
      return `${seller.person.firstName || ''} ${seller.person.lastName || ''}`.trim();
    }
    
    // Si tiene fullName directo
    if (seller.fullName) return seller.fullName;
    if (seller.name) return seller.name;
    
    return '';
  };

  // Solo mostrar alerta si tiene vendedor asignado con nombre y es diferente al actual
  const currentAssignedSellerName = customerDetails?.assignedSeller
    ? extractSellerName(customerDetails.assignedSeller)
    : '';

  const isAssignedToOtherSeller =
    customerDetails?.assignedSeller && 
    currentAssignedSellerName && 
    customerDetails.assignedSeller.id !== sellerId;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 p-4 pt-[10vh]">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-bold text-foreground">Asignar Cliente</h2>
            <p className="text-sm text-muted mt-0.5">{sellerName}</p>
          </div>
          <button
            onClick={handleClose}
            disabled={isAssigning}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-muted" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* AutoComplete - Carga todos los clientes y filtra localmente */}
          <AutoComplete
            label="Buscar Cliente"
            placeholder="Nombre, email o teléfono..."
            options={customerOptions}
            value={selectedCustomer}
            onChange={handleSelectCustomer}
            disabled={isLoadingCustomers || isLoadingDetails}
          />

          {/* Selected Customer Details */}
          {selectedCustomer && customerDetails && (
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="space-y-1">
                <p className="font-semibold text-foreground">{customerDetails.name || selectedCustomer.label}</p>
                {customerDetails.phone && (
                  <p className="text-sm text-muted">📱 {customerDetails.phone}</p>
                )}
                {customerDetails.email && (
                  <p className="text-sm text-muted">📧 {customerDetails.email}</p>
                )}
                {customerDetails.assignedSeller ? (
                  <p className="text-sm text-muted">
                    👤 Vendedor: {extractSellerName(customerDetails.assignedSeller)}
                  </p>
                ) : (
                  <p className="text-sm text-muted italic">Sin vendedor asignado</p>
                )}
              </div>
            </div>
          )}

          {isLoadingDetails && (
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700">⏳ Cargando detalles del cliente...</p>
            </div>
          )}

          {/* Warning Alert - Already assigned to different seller */}
          {isAssignedToOtherSeller && (
            <Alert variant="warning">
              <div className="flex flex-col gap-1 w-full">
                <strong>⚠️ Cliente asignado a otro vendedor</strong>
                <span className="text-sm">
                  Actualmente está asignado a <strong>{currentAssignedSellerName}</strong>.
                  Al continuar, se reasignará a <strong>{sellerName}</strong>.
                </span>
              </div>
            </Alert>
          )}

          {/* Error Alert */}
          {error && (
            <Alert variant="error">
              {error}
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 justify-between">
            <Button
              type="button"
              variant="outlined"
              onClick={handleClose}
              disabled={isAssigning}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!selectedCustomer || !customerDetails || isAssigning || isLoadingDetails}
            >
              {isAssigning ? 'Asignando...' : 'Asignar Cliente'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
