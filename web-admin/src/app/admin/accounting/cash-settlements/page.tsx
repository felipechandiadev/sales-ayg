import { Metadata } from 'next';
import { Card } from '@felipechandiadev/ui';
import { CashSettlementsPanel } from '@/features/cash-settlements/components/CashSettlementsPanel';
import {
  getCashSettlementsAction,
  getSellerCashBalancesAction,
  type AdminCashSettlement,
  type SellerCashBalance,
} from '@/features/cash-settlements/actions/cash-settlements.actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Rendiciones | Admin',
  description: 'Efectivo en poder de los vendedores y rendiciones por revisar',
};

export default async function CashSettlementsPage() {
  let settlements: AdminCashSettlement[] = [];
  let balances: SellerCashBalance[] = [];
  let error: string | null = null;

  try {
    [settlements, balances] = await Promise.all([getCashSettlementsAction(), getSellerCashBalancesAction()]);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error al cargar las rendiciones';
    console.error('Cash settlements page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      {error ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <CashSettlementsPanel settlements={settlements} balances={balances} />
      )}
    </div>
  );
}
