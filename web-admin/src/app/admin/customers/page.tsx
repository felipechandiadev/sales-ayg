export const dynamic = 'force-dynamic';

import { getCustomers } from '@/features/customers/actions/customers.action';
import CustomersPageClient from '@/features/customers/components/CustomersPage';

export default async function CustomersPage({ searchParams }: { searchParams: any }) {
  const result = await getCustomers(searchParams);
  const rows = result.data || [];
  const total = result.total || rows.length;

  return (
    <div className="w-full">
      {/* pass server data to client wrapper */}
      <CustomersPageClient initialRows={rows} total={total} />
    </div>
  );
}
