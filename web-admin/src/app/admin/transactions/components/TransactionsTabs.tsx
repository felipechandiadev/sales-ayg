'use client';

import { Tabs } from '@felipechandiadev/ui';

const transactionsTabs = [
  { label: 'Notas de Venta', url: '/admin/transactions/sale-orders' },
  { label: 'Ventas', url: '/admin/transactions/sales' },
];

export default function TransactionsTabs() {
  return <Tabs items={transactionsTabs} />;
}
