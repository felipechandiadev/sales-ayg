'use client';

import Link from 'next/link';
import { useCustomerDetail } from '../hooks/useCustomerDetail';
import { CustomerDetailContent } from './CustomerDetailContent';

/** Full-page version of the customer detail: shareable URL and room for wide tables. */
export function CustomerDetailPage({ customerId }: { customerId: string }) {
  const { customer, isLoading } = useCustomerDetail(customerId);

  return (
    <div className="w-full space-y-3">
      <Link href="/admin/customers" className="inline-block text-sm text-neutral-600 hover:text-neutral-900 print:hidden">
        ← Volver a clientes
      </Link>
      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <CustomerDetailContent customer={customer} isLoading={isLoading} mode="page" />
      </div>
    </div>
  );
}
