export interface CompanyBankAccount {
  id: string;
  companyId: string;
  accountNumber: string;
  bankName: string;
  accountHolder: string;
  accountType: 'Cuenta Corriente' | 'Cuenta de Ahorro' | 'Cuenta de Inversión';
  currency: 'UF' | 'CLP' | 'USD' | 'EUR';
  isActive: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface CreateCompanyBankAccountDTO {
  accountNumber: string;
  bankName: string;
  accountHolder: string;
  accountType: 'Cuenta Corriente' | 'Cuenta de Ahorro' | 'Cuenta de Inversión';
  currency: 'UF' | 'CLP' | 'USD' | 'EUR';
  notes?: string;
}

export interface UpdateCompanyBankAccountDTO extends Partial<CreateCompanyBankAccountDTO> {
  isActive?: boolean;
}
