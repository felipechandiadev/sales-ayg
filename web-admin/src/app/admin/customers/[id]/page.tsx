import { CustomerDetailPage } from '@/features/customers/components/CustomerDetailPage';

export const dynamic = 'force-dynamic';

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetailPage customerId={id} />;
}
