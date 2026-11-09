import { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';
import { getSalesAction, type GetSalesResponse } from '@/features/accounting/actions/get-sales.action';
import { SalesTableClient } from './ui/SalesTableClient';
import { Card } from '@/shared/components/ui/Card';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Ventas Confirmadas | Admin',
  description: 'Listado de todas las ventas confirmadas',
};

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

async function SalesServerContent({ searchParams }: PageProps) {
  const params = await searchParams;
  
  const page = params.page ? parseInt(params.page, 10) : 1;
  const limit = params.limit ? parseInt(params.limit, 10) : 25;
  const sortField = params.sortField;
  const sort = (params.sort as 'asc' | 'desc') || undefined;
  const search = params.search || undefined;
  const filters = params.filters || undefined;
  const filtration = params.filtration || undefined;

  let result: GetSalesResponse = {
    data: [],
    total: 0,
    page: 1,
    limit: 25,
  };
  let error: string | null = null;

  try {
    result = await getSalesAction(page, limit, sortField, sort, search, filters, filtration);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error desconocido';
    console.error('[SalesPage] Error:', error);
  }

  if (error === 'UNAUTHORIZED') {
    redirect('/');
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50 p-4">
        <p className="text-red-700">❌ Error: {error}</p>
      </Card>
    );
  }

  return (
    <SalesTableClient
      initialData={result.data}
      total={result.total}
      page={result.page}
      limit={result.limit}
    />
  );
}

export default function SalesPage(props: PageProps) {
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
      <SalesServerContent searchParams={props.searchParams} />
    </Suspense>
  );
}
