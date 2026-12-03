import type { RawTransaction } from '@/features/sales/types/sales.types';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { SalesTable } from '@/features/sales/components/SalesTable';
import type { Sale } from '@/features/sales/types/sales.types';
import { SERVER_API_URL } from '@/lib/api/config';

export const dynamic = 'force-dynamic';

async function fetchSales(token: string): Promise<Sale[]> {
  try {
    const backendUrl = SERVER_API_URL;
    
    const response = await fetch(`${backendUrl}/transactions/sales`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: 'Unknown error',
      }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    
    const getCustomerName = (tx: RawTransaction): string => {
      if (tx.customer?.person?.firstName) {
        const first = tx.customer.person.firstName || '';
        const last = tx.customer.person.lastName || '';
        return `${first} ${last}`.trim();
      }
      if (tx.customer?.person?.businessName) {
        return tx.customer.person.businessName;
      }
      return 'N/A';
    };

    return (data.data || []).map((tx: RawTransaction) => ({
      id: tx.id,
      documentNumber: tx.documentNumber,
      amount: Number(tx.amount),
      customerName: getCustomerName(tx),
      sellerName: tx.sellerName || '-',
      status: tx.status,
      createdAt: tx.createdAt,
    }));
  } catch (error) {
    console.error('Error fetching sales:', error);
    return [];
  }
}

export default async function SalesPage() {
  const session = await getServerSession(authOptions);
  const token = session?.user?.accessToken;
  
  let sales: Sale[] = [];
  let error: string | null = null;

  if (token) {
    sales = await fetchSales(token);
  } else {
    error = 'No autenticado';
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Ventas</h1>
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">❌ Error: {error}</p>
        </div>
      )}
      {!error && sales.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <p className="text-yellow-800">⚠️ No hay ventas disponibles</p>
        </div>
      )}
      <SalesTable sales={sales} />
    </div>
  );
}
