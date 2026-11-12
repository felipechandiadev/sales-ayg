import type { Customer } from './customer.types';

export interface CustomerDetail extends Customer {
  assignedSeller?: {
    id: string;
    userName?: string;
    person?: {
      firstName: string;
      lastName: string;
    };
    user?: {
      userName?: string;
      person?: {
        firstName?: string;
        lastName?: string;
      };
    };
    commissionPercentage: number;
  };
  recentTransactions?: Array<{
    id: string;
    type: string;
    amount: number;
    date: string;
    status: string;
  }>;
}
