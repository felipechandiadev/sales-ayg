'use client';

import { Building2 } from 'lucide-react';
import type { Company } from '../types/company.types';
import { companyService } from '../services/company.service';

interface CompanyHeaderProps {
  company: Company;
}

export function CompanyHeader({ company }: CompanyHeaderProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 flex items-start justify-between">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-primary/10 rounded-lg">
          <Building2 className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            {companyService.getCompanyDisplayName(company)}
          </h1>
          <p className="text-sm text-neutral-500 mt-1">RUT: {companyService.formatRUT(company.rut)}</p>
        </div>
      </div>
      <div className="text-right">
        <span className="inline-block px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
          Activa
        </span>
      </div>
    </div>
  );
}
