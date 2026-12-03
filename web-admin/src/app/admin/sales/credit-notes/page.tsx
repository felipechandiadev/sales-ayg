import type { RawTransaction } from '@/features/sales/types/sales.types';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { CreditNotesTable } from '@/features/sales/components/CreditNotesTable';
import type { CreditNote } from '@/features/sales/types/sales.types';
import { SERVER_API_URL } from '@/lib/api/config';

export const dynamic = 'force-dynamic';

async function fetchCreditNotes(token: string, query: { page?: string; limit?: string }): Promise<{ rows: CreditNote[]; total: number }> {
  try {
    const backendUrl = SERVER_API_URL;
    
    const params = new URLSearchParams();
    if (query.page) params.set('page', query.page);
    if (query.limit) params.set('limit', query.limit);
    const qs = params.toString();

    const response = await fetch(`${backendUrl}/transactions/credit-notes${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      cache: 'no-store',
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
    
    const rows: CreditNote[] = (data.data || []).map((tx: RawTransaction) => ({
      id: tx.id,
      referenceDocument: tx.referenceDocumentNumber,
      amount: Number(tx.amount),
      createdAt: tx.createdAt,
    }));
    return { rows, total: data.total ?? rows.length };
  } catch (error) {
    console.error('Error fetching credit notes:', error);
    return { rows: [], total: 0 };
  }
}

export default async function CreditNotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const session = await getServerSession(authOptions);
  const token = session?.user?.accessToken;
  
  let creditNotes: CreditNote[] = [];
  let total = 0;
  let error: string | null = null;

  if (token) {
    const result = await fetchCreditNotes(token, { page: first(query.page), limit: first(query.limit) });
    creditNotes = result.rows;
    total = result.total;
  } else {
    error = 'No autenticado';
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Notas de Crédito</h1>
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">❌ Error: {error}</p>
        </div>
      )}
      {!error && creditNotes.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <p className="text-yellow-800">⚠️ No hay notas de crédito disponibles</p>
        </div>
      )}
      <CreditNotesTable creditNotes={creditNotes} totalRows={total} />
    </div>
  );
}
