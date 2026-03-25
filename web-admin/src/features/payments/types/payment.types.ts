export interface Payment {
  id: string;
  supplier: string;
  amount: number;
  paymentDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentDTO {
  supplier: string;
  amount: number;
  paymentDate: string;
}
