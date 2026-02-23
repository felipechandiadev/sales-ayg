// Types used across sales feature

export interface SaleNote {
  id: string;
  documentNumber: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
}

export interface Sale {
  id: string;
  documentNumber: string;
  amount: number;
  customerName: string;
  createdAt: string;
}

export interface CreditNote {
  id: string;
  referenceDocument: string;
  amount: number;
  createdAt: string;
}
