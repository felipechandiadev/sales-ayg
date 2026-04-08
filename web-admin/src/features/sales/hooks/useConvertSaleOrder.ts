'use client';

import { useState } from 'react';
import { convertSaleOrderToSaleAction } from '../actions/convert-sale-order-to-sale.action';

interface ConvertPayload {
  saleOrderId: string;
  invoiceNumber: string;
  paymentTerms: Array<{
    dueDate: string;
    amount: number;
    paymentMethod: 'CASH' | 'TRANSFER' | 'CHECK' | 'DEBIT' | 'CREDIT' | 'INTERNAL_CREDIT';
  }>;
  file?: File | null;
}

export function useConvertSaleOrder() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const convert = async (payload: ConvertPayload): Promise<string> => {
    setIsPending(true);
    setError(null);

    try {
      const result = await convertSaleOrderToSaleAction(payload);
      return result.invoiceNumber;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al generar factura';
      setError(message);
      throw err;
    } finally {
      setIsPending(false);
    }
  };

  return {
    convert,
    isPending,
    error,
  };
}
