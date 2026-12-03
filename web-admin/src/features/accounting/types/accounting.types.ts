// Types used across accounting feature

export interface LedgerEntry {
  id: string;
  accountCode: string;
  accountName?: string | null;
  description: string;
  debit: number;
  credit: number;
  date: string;
  runningBalance?: number;
  createdAt?: string;
  transactionId?: string;
  customerId?: string;
}

export interface LedgerTotals {
  totalDebit: number;
  totalCredit: number;
}

export interface LedgerResponse {
  entries: LedgerEntry[];
  totals: LedgerTotals;
  /** Movimientos de esta página. */
  count: number;
  /** Movimientos que cumplen el filtro, en todas las páginas. */
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface AccountReceivable {
  id: string; // Debt commitment ID
  customerId: string;
  customerName: string;
  sellerName?: string;
  saleFolio?: string;
  documentNumber?: string; // CP-XXXXXX
  totalPending: number;
  nextDue?: string;
  status?: string;
  debtCommitmentId?: string;
}

export interface AccountsReceivableResponse {
  data: AccountReceivable[];
  /** Compromisos pendientes en todas las páginas. */
  total?: number;
  /** Monto pendiente sumado de todas las páginas, no solo de la visible. */
  totalPending?: number;
  page?: number;
  limit?: number;
  timestamp: string;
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

export interface Sale {
  id: string;
  documentNumber: string;
  invoiceFolio?: string;
  saleOrderDocumentNumber?: string | null;
  amount: number;
  netAmount: number;
  taxAmount: number;
  itemsCount: number;
  customerName: string;
  sellerName?: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
  status: string;
  attachedMedia?: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    fileSize?: number;
    fileUrl: string;
    uploadedAt?: string;
  }>;
  mediaCount?: number;
}

export interface SalesResponse {
  data: Sale[];
  total: number;
  page: number;
  limit: number;
  timestamp: string;
}

export interface Payment {
  id: string;
  documentNumber: string;
  amount: number;
  paymentMethod: string;
  customerName: string;
  createdAt: string;
  status: string;
  mediaCount?: number;
  attachedMedia?: AttachedMedia[];
}

export interface AttachedMedia {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface ReceivedPaymentsResponse {
  data: Payment[];
  /** Pagos que cumplen el filtro, en todas las páginas. */
  total?: number;
  page?: number;
  limit?: number;
  timestamp: string;
}
