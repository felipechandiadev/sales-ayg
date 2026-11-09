'use client';

import { Tabs } from '@felipechandiadev/ui';

const catalogTabs = [
  { label: 'Productos', url: '/admin/catalog/products' },
  { label: 'Categorías', url: '/admin/catalog/categories' },
  { label: 'Unidades', url: '/admin/catalog/units' },
];

export default function CatalogTabs() {
  return <Tabs items={catalogTabs} />;
}