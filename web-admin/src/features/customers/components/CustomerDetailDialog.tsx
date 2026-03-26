'use client';

import Dialog from '@/shared/components/ui/Dialog/Dialog';
import type { Customer } from '../types/customer.types';
import { useCustomerDetail } from '../hooks/useCustomerDetail';
import { CustomerDetailContent } from './CustomerDetailContent';

interface CustomerDetailDialogProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
}

export function CustomerDetailDialog({ customer, isOpen, onClose }: CustomerDetailDialogProps) {
  const { customer: customerDetail, isLoading } = useCustomerDetail(isOpen && customer ? customer.id || null : null);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Detalle del Cliente"
      size="custom"
      maxWidth="1000px"
      maxHeight="85vh"
    >
      <CustomerDetailContent customer={customerDetail || null} isLoading={isLoading} />
    </Dialog>
  );
}
