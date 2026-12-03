import type { RawTransaction } from '@/features/sales/types/sales.types';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';
import type { SaleNote } from '@/features/sales/types/sales.types';
import { SERVER_API_URL } from '@/lib/api/config';

export const dynamic = 'force-dynamic';

async function fetchSaleNotes(token: string): Promise<SaleNote[]> {
  try {
    const backendUrl = SERVER_API_URL;
    
    const response = await fetch(`${backendUrl}/transactions/sale-orders`, {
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
      customerName: getCustomerName(tx),
      sellerName: tx.sellerName || '-',
      total: Number(tx.amount),
      amount: Number(tx.amount),
      netAmount: Number(tx.netAmount) || 0,
      taxAmount: Number(tx.taxAmount) || 0,
      status: tx.status,
      createdAt: tx.createdAt,
    }));
  } catch (error) {
    console.error('Error fetching sale notes:', error);
    return [];
  }
}

export default async function SaleNotesPage() {
  const session = await getServerSession(authOptions);
  const token = session?.user?.accessToken;
  
  let notes: SaleNote[] = [];
  let error: string | null = null;

  if (token) {
    notes = await fetchSaleNotes(token);
  } else {
    error = 'No autenticado';
  }

  return (
    <div>
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">❌ Error: {error}</p>
        </div>
      )}
      {!error && notes.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <p className="text-yellow-800">⚠️ No hay notas de venta disponibles</p>
        </div>
      )}
      <SaleNotesTable notes={notes} />
    </div>
  );
}
