"use client";

import Tabs, { TabItem } from '@/shared/components/ui/Tabs/Tabs';

const tabs: TabItem[] = [
  { label: 'Cuentas por cobrar', url: '/admin/accounting/accounts-receivable?tab=accounts-receivable' },
  { label: 'Pagos recibidos', url: '/admin/accounting/received-payments?tab=received-payments' },
  { label: 'Libro mayor', url: '/admin/accounting/general-ledger?tab=general-ledger' },
  { label: 'Transacciones bancarias', url: '/admin/accounting/bank-transactions?tab=bank-transactions' },
  { label: 'Caja vendedores', url: '/admin/accounting/salesperson-cash?tab=salesperson-cash' },
];

export default function AccountingTabs() {
  return <Tabs items={tabs} />;
}
