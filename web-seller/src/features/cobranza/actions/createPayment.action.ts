'use server';

/**
 * Create Payment Server Action
 * Handles payment creation with backend communication
 */

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { paymentsService } from '../services/payments.service';
import type { CreatePaymentDTO, PaymentResponse } from '../types/cobranza.types';

export async function createPaymentAction(
  payload: CreatePaymentDTO
): Promise<{ success: boolean; data?: PaymentResponse; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return {
        success: false,
        error: 'No authentication token available',
      };
    }

    const response = await paymentsService.createPayment(
      payload,
      session.user.accessToken
    );

    return {
      success: true,
      data: response,
    };
  } catch (error) {
    console.error('Error creating payment:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create payment',
    };
  }
}
