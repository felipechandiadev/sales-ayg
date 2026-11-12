export interface CustomerPendingCommitment {
  id: string;
  documentNumber: string | null;
  saleFolio: string | null;
  amount: number;
  dueDate: string | null; // YYYY-MM-DD
  daysOverdue: number;
}

export interface CustomerRecentTransaction {
  id: string;
  type: 'SALE' | 'CUSTOMER_PAYMENT' | 'CREDIT_NOTE' | string;
  documentNumber: string;
  amount: number;
  date: string; // ISO
  status: string;
}

/** Response of GET /customers/:id/summary */
export interface CustomerSummary {
  creditLimit: number;
  currentBalance: number;
  availableCredit: number;
  overdueAmount: number;
  overdueCount: number;
  oldestDaysOverdue: number;
  pendingCommitments: CustomerPendingCommitment[];
  recentTransactions: CustomerRecentTransaction[];
}
