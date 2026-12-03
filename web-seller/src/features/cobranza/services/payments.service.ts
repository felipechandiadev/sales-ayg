/**
 * Payments Service
 * Handles API calls to backend for payment operations
 */

import { BACKEND_API_URL } from '@/lib/config';
import { normalizePaymentResponse } from '../utils/payment-response';
import type {
  DebtCommitment,
  GetPendingCommitmentsResponse,
  CreatePaymentDTO,
  PaymentResponse,
} from '../types/cobranza.types';

export const paymentsService = {
  /**
   * Get pending/partially paid commitments for a specific customer
   */
  async getPendingCommitmentsByCustomer(
    customerId: string,
    token: string
  ): Promise<DebtCommitment[]> {
    const response = await fetch(
      `${BACKEND_API_URL}/transactions/pending-commitments-by-customer/${customerId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch pending commitments: ${response.statusText}`
      );
    }

    const data: GetPendingCommitmentsResponse = await response.json();
    return data.data;
  },

  /**
   * Create a new payment (full or partial)
   */
  async createPayment(
    payload: CreatePaymentDTO,
    token: string
  ): Promise<PaymentResponse> {
    const response = await fetch(
      `${BACKEND_API_URL}/transactions/payments`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `Payment creation failed: ${response.statusText}`);
    }

    return normalizePaymentResponse(await response.json());
  },

  /**
   * Recibo de un cobro en PDF. Devuelve el archivo para guardarlo o abrirlo.
   */
  async downloadReceipt(paymentId: string, token: string): Promise<Blob> {
    const response = await fetch(`${BACKEND_API_URL}/transactions/${paymentId}/receipt`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error(response.status === 404 ? 'No se encontró el recibo' : `No se pudo descargar el recibo (${response.status})`);
    }
    return response.blob();
  },

  /**
   * Get payment details by ID
   */
  async getPaymentById(paymentId: string, token: string): Promise<PaymentResponse> {
    const response = await fetch(
      `${BACKEND_API_URL}/transactions/payments/${paymentId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch payment: ${response.statusText}`);
    }

    return response.json();
  },
};
