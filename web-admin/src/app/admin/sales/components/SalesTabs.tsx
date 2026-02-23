"use client";

import Tabs, { TabItem } from '@/shared/components/ui/Tabs/Tabs';

const tabs: TabItem[] = [
  { label: 'Notas de venta', url: '/admin/sales/sale-notes?tab=sale-notes' },
  { label: 'Ventas', url: '/admin/sales/sales?tab=sales' },
  { label: 'Notas de crédito', url: '/admin/sales/credit-notes?tab=credit-notes' },
];

export default function SalesTabs() {
  return <Tabs items={tabs} />;
}
