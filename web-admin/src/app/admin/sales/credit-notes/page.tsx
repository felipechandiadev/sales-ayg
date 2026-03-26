import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { CreditNotesTable } from '@/features/sales/components/CreditNotesTable';
import type { CreditNote } from '@/features/sales/types/sales.types';

export const dynamic = 'force-dynamic';

async function fetchCreditNotes(token: string): Promise<CreditNote[]> {
  try {
    const backendUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';
    
    const response = await fetch(`${backendUrl}/transactions/credit-notes`, {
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
    
    return (data.data || []).map((tx: any) => ({
      id: tx.id,
      referenceDocument: tx.referenceDocumentNumber,
      amount: Number(tx.amount),
      createdAt: tx.createdAt,
    }));
  } catch (error) {
    console.error('Error fetching credit notes:', error);
    return [];
  }
}

export default async function CreditNotesPage() {
  const session = await getServerSession(authOptions);
  const token = (session?.user as any)?.accessToken;
  
  let creditNotes: CreditNote[] = [];
  let error: string | null = null;

  if (token) {
    creditNotes = await fetchCreditNotes(token);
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
      <CreditNotesTable creditNotes={creditNotes} />
    </div>
  );
}
