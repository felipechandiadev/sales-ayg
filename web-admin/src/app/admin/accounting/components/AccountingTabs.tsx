"use client";

import Tabs, { TabItem } from '@/shared/components/ui/Tabs/Tabs';

const accountingTabs: TabItem[] = [
  { label: 'Cuentas por cobrar', url: '/admin/accounting/accounts-receivable' },
  { label: 'Pagos recibidos', url: '/admin/accounting/received-payments' },
  { label: 'Transacciones bancarias', url: '/admin/accounting/bank-transactions' },
  { label: 'Caja vendedores', url: '/admin/accounting/salesperson-cash' },
  { label: 'Libro mayor', url: '/admin/accounting/general-ledger' },
  { label: 'Plan de Cuentas', url: '/admin/accounting/chart-of-accounts' },
];

export default function AccountingTabs() {
  return <Tabs items={accountingTabs} />;
}
