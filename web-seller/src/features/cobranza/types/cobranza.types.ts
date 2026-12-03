/**
 * Cobranza Feature Types and DTOs
 */

export type PaymentStatus = 'PENDING' | 'PARTIALLY_PAID' | 'PAID';
// Match backend enum values: CASH, TRANSFER, CHECK, DEBIT, CREDIT, INTERNAL_CREDIT
export type PaymentMethod = 'CASH' | 'TRANSFER' | 'CHECK' | 'DEBIT' | 'CREDIT' | 'INTERNAL_CREDIT';

/**
 * Commitment from backend - represents a pending/partially paid debt
 */
export interface DebtCommitment {
  id: string;
  amount: number;
  dueDate: string; // ISO date
  status: PaymentStatus;
  paymentMethod?: PaymentMethod;
  customerName: string;
  customerRUT?: string;
  transactionDocumentNumber: string;
  transactionId: string;
}

/**
 * Pending commitments list response from backend
 */
export interface GetPendingCommitmentsResponse {
  data: DebtCommitment[];
  count: number;
  timestamp: string;
}

/**
 * Wizard step state
 */
export type CobranzaStep = 1 | 2 | 3 | 4 | 5;

/**
 * Payment form state
 */
export interface PaymentFormState {
  customerId: string;
  customerName: string;
  selectedCommitmentId: string;
  commitmentAmount: number; // Original debt amount
  paymentAmount: number; // Amount being paid (can be partial)
  paymentMethod: PaymentMethod;
  reference: string; // Cheque number, transfer ref, etc
  notes: string;
  mediaIds: string[]; // Uploaded media IDs (proof of payment)
}

/**
 * Cobranza wizard state
 */
export interface CobranzaWizardState {
  currentStep: CobranzaStep;
  formData: PaymentFormState;
  pendingCommitments: DebtCommitment[];
  isLoading: boolean;
  error?: string;
}

/**
 * Create payment request DTO
 */
export interface CreatePaymentDTO {
  debtCommitmentId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  reference: string;
  notes?: string;
  mediaIds?: string[];
}

/**
 * Payment response from backend
 */
export interface PaymentResponse {
  id: string;
  debtCommitmentId: string;
  amount: number;
  createdAt: string;
  status: 'success' | 'partial' | 'error';
  /** Número del recibo (COB-...). */
  documentNumber?: string;
  message?: string;
  remainingBalance?: number; // If partial payment, remaining debt
  newDebtCommitmentId?: string; // If partial payment, new commitment for remaining debt
}

/**
 * Success state after payment completion
 */
export interface SuccessPaymentState {
  /** Id real del cobro: con él se pide el recibo al servidor. */
  paymentId: string;
  /** Número del recibo (COB-...). */
  receiptNumber?: string;
  amount: number;
  customerName: string;
  transactionDocumentNumber: string;
  isPartialPayment: boolean;
  remainingBalance?: number;
}
