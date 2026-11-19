import type { Seller } from './seller.types';

export interface PersonData {
  id?: string;
  firstName?: string;
  lastName?: string;
  businessName?: string;
  documentType?: 'RUN' | 'RUT' | 'PASSPORT' | 'OTHER';
  documentNumber?: string;
  email?: string;
  phoneNumber?: string;
  region?: string;
  commune?: string;
  address?: string;
}

export interface UpdatePersonalInfoDTO {
  firstName?: string;
  lastName?: string;
  businessName?: string;
  documentType?: 'RUN' | 'RUT' | 'PASSPORT' | 'OTHER';
  documentNumber?: string;
  email?: string;
  phoneNumber?: string;
  region?: string;
  commune?: string;
  address?: string;
}

export interface BankAccount {
  id?: string;
  bankName?: string;
  accountType?: string;
  accountNumber?: string;
  accountHolderName?: string;
  isPrimary?: boolean;
  currentBalance?: number;
}

export interface AssignedCustomer {
  id: string;
  name: string;
  totalSales?: number;
  lastSaleDate?: string;
}

export interface SellerDetail extends Seller {
  commissionType: 'SALES' | 'COLLECTION';
  person?: PersonData;
  bankAccounts?: BankAccount[];
  assignedCustomers?: AssignedCustomer[];
}

export interface CommissionHistoryEntry {
  date: string;
  oldCommissionType?: 'SALES' | 'COLLECTION';
  newCommissionType?: 'SALES' | 'COLLECTION';
  oldCommission: number;
  newCommission: number;
  change?: number;
  reason?: string | null;
  changedByName?: string | null;
  oldPlanName?: string | null;
  newPlanName?: string | null;
}
