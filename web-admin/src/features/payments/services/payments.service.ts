import { apiClient } from '@/lib/api/client';
import type { Payment, CreatePaymentDTO } from '../types/payment.types';

export const paymentsService = {
  async getPayments(): Promise<Payment[]> {
    return apiClient.get('/payments');
  },

  async createPayment(data: CreatePaymentDTO): Promise<Payment> {
    return apiClient.post('/payments', data);
  },
};
