"use client";

import { useMemo, useState } from 'react';
import Alert from '@/shared/components/ui/Alert/Alert';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';
import { usePayments } from '../hooks/usePayments';
import PaymentsTable from './PaymentsTable';
import { matchPaymentBySearch } from '../utils/payment.utils';
import CreatePaymentDialog from '@/features/payments/components/CreatePaymentDialog';
import type { CreatePaymentDTO } from '../types/payment.types';
import { paymentsService } from '../services/payments.service';

export function PaymentsPage() {
  const { payments, isLoading, error, refetch } = usePayments();
  const [search, setSearch] = useState('');
  const [openCreateDialog, setOpenCreateDialog] = useState(false);

  const filteredRows = useMemo(() => {
    return payments.filter((payment) => matchPaymentBySearch(payment.supplier, search));
  }, [payments, search]);

  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-center py-8">
        <DotProgress />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error">
        No se pudo cargar la lista de pagos.
      </Alert>
    );
  }

  const handleCreatePayment = async (payload: CreatePaymentDTO) => {
    await paymentsService.createPayment(payload);
    await refetch();
  };

  return (
    <>
      <PaymentsTable
        rows={filteredRows}
        onSearchChange={setSearch}
        onCreate={() => setOpenCreateDialog(true)}
      />

      <CreatePaymentDialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
        onSubmit={handleCreatePayment}
      />
    </>
  );
}

export default PaymentsPage;
