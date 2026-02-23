// Types used across accounting feature

export interface LedgerEntry {
  id: string;
  accountCode: string;
  description: string;
  debit: number;
  credit: number;
  date: string;
}

export interface Transaction {
  id: string;
  documentNumber: string;
  type: string;
  amount: number;
  createdAt: string;
}

export interface AccountMovement {
  id: string;
  vendor?: string;
  amount: number;
  date: string;
  status?: string;
}
