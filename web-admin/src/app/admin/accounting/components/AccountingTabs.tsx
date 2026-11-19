"use client";

import { Tabs, TabItem } from '@felipechandiadev/ui';

const accountingTabs: TabItem[] = [
  { label: 'Cuentas por cobrar', url: '/admin/accounting/accounts-receivable' },
  { label: 'Pagos recibidos', url: '/admin/accounting/received-payments' },
  { label: 'Rendiciones', url: '/admin/accounting/cash-settlements' },
  { label: 'Libro mayor', url: '/admin/accounting/general-ledger' },
  { label: 'Plan de Cuentas', url: '/admin/accounting/chart-of-accounts' },
];

export default function AccountingTabs() {
  return <Tabs items={accountingTabs} />;
}
