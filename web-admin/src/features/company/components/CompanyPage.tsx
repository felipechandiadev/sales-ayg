'use client';

import { useCompany } from '../hooks/useCompany';
import { CompanyHeader } from './CompanyHeader';
import { CompanyInfoSection } from './CompanyInfoSection';
import { CompanyAccountsSection } from './CompanyAccountsSection';
import DotProgress from '@/shared/components/ui/DotProgress/DotProgress';

export default function CompanyPage() {
  const { company, isLoading, isError } = useCompany();

  if (isLoading) {
    return <DotProgress />;
  }

  if (isError || !company) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-neutral-600">No se pudo cargar la información de la empresa</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CompanyHeader company={company} />
      <CompanyInfoSection company={company} />
      <CompanyAccountsSection companyId={company.id} />
    </div>
  );
}
