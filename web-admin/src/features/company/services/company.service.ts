import type { Company } from '../types/company.types';

export const companyService = {
  formatRUT(rut: string): string {
    if (!rut) return '';
    const cleaned = rut.replace(/[^0-9k]/gi, '');
    if (cleaned.length <= 1) return cleaned;
    const body = cleaned.slice(0, -1);
    const dv = cleaned.slice(-1);
    const formatted = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${formatted}-${dv}`;
  },

  getCompanyDisplayName(company: Company | null): string {
    if (!company) return 'Empresa no encontrada';
    return company.razonSocial || 'Empresa';
  },

  getCompanyPhone(company: Company | null): string {
    if (!company) return '-';
    return company.telefonoCorporativo || '-';
  },

  getCompanyEmail(company: Company | null): string {
    if (!company) return '-';
    return company.correoElectronico || '-';
  },
};
