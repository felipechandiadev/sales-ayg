export type PersonType = 'NATURAL' | 'COMPANY';
export type DocumentType = 'RUN' | 'RUT' | 'PASSPORT' | 'OTHER';

export interface PersonBankAccount {
  accountKey?: string;
  bankName?: string;
  accountType?: string;
  accountNumber: string;
  accountHolderName?: string;
  isPrimary?: boolean;
  notes?: string;
  currentBalance?: number;
}

export interface Person {
  id?: string;
  type: PersonType; // NATURAL o COMPANY
  firstName?: string; // Persona natural
  lastName?: string;
  businessName?: string; // Empresa
  documentType?: DocumentType;
  documentNumber: string;
  email?: string;
  phone?: string;
  address?: string;
  region?: string | null;
  commune?: string | null;
  bankAccounts?: PersonBankAccount[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Customer {
  id?: string;
  person: Person;
  creditLimit: number;
  currentBalance?: number;
  paymentTermsDays: number;
  assignedSellerId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateCustomerDTO {
  firstName?: string;
  lastName?: string;
  businessName?: string;
  documentType: DocumentType;
  documentNumber: string;
  email?: string;
  phone?: string;
  address?: string;
  region?: string | null;
  commune?: string | null;
  creditLimit: number;
  paymentTermsDays: number;
  assignedSellerId?: string;
}
