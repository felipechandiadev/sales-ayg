'use client';

import Tabs from '@/shared/components/ui/Tabs/Tabs';

const transactionsTabs = [
  { label: 'Notas de Venta', url: '/admin/transactions/sale-orders' },
  { label: 'Ventas Confirmadas', url: '/admin/transactions/sales' },
];

export default function TransactionsTabs() {
  return <Tabs items={transactionsTabs} />;
}
