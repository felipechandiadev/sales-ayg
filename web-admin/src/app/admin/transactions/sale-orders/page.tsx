import { Suspense } from 'react';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';
import { getSalesNotes, type GetSalesNotesResponse } from '@/features/sales/actions/get-sales-notes.action';
import { SaleNotesTableClient } from './ui/SaleNotesTableClient';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    search?: string;
    filters?: string;
    filtration?: string;
    sortField?: string;
    sort?: string;
  }>;
}

async function SaleOrdersServerContent({ searchParams }: PageProps) {
  const params = await searchParams;
  
  const page = params.page ? parseInt(params.page, 10) : 1;
  const limit = params.limit ? parseInt(params.limit, 10) : 25;
  const sortField = params.sortField;
  const sort = (params.sort as 'asc' | 'desc') || undefined;
  const search = params.search || undefined;
  const filters = params.filters || undefined;
  const filtration = params.filtration || undefined;

  let result: GetSalesNotesResponse = {
    data: [],
    total: 0,
    page: 1,
    limit: 25,
  };
  let error: string | null = null;

  try {
    result = await getSalesNotes(page, limit, sortField, sort, search, filters, filtration);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error desconocido';
    console.error('[SaleOrdersPage] Error:', error);
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <p className="text-red-800">❌ Error: {error}</p>
      </div>
    );
  }

  return (
    <SaleNotesTableClient
      initialData={result.data}
      total={result.total}
      page={result.page}
      limit={result.limit}
    />
  );
}

export default function SaleOrdersPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen w-full">
          <DotProgress 
            size={20} 
            gap={12} 
            totalSteps={5}
            interval={350}
          />
        </div>
      }
    >
      <SaleOrdersServerContent searchParams={props.searchParams} />
    </Suspense>
  );
}
