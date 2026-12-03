import { apiClient } from '@/lib/api/client';
import type { SaleNote, Sale, CreditNote, RawTransaction } from '../types/sales.types';
import { logger } from '@/shared/utils/logger';

// Helper function to extract customer name from various possible structures
function getCustomerName(transaction: RawTransaction): string {
  // Try direct customer object with person
  if (transaction.customer?.person?.firstName) {
    const first = transaction.customer.person.firstName || '';
    const last = transaction.customer.person.lastName || '';
    return `${first} ${last}`.trim();
  }
  // Try customer with businessName
  if (transaction.customer?.person?.businessName) {
    return transaction.customer.person.businessName;
  }
  // Try direct businessName on customer
  if (transaction.customer?.businessName) {
    return transaction.customer.businessName;
  }
  // Try direct firstName/lastName on customer
  if (transaction.customer?.firstName) {
    const first = transaction.customer.firstName || '';
    const last = transaction.customer.lastName || '';
    return `${first} ${last}`.trim();
  }
  // Fallback
  return 'N/A';
}

export const salesService = {
  async getSaleNotes(token?: string): Promise<SaleNote[]> {
    try {
      const response = await apiClient.get<{ data: RawTransaction[] }>('/transactions/sale-orders', token);
      logger.debug('Sale notes response:', response); // Debug log
      
      // Transform backend Transaction objects to SaleNote format
      return (response.data || []).map((tx: RawTransaction) => ({
        id: tx.id,
        documentNumber: tx.documentNumber,
        customerName: getCustomerName(tx),
        sellerName: tx.sellerName || '-', // Add seller name from backend
        amount: Number(tx.amount),
        netAmount: Number(tx.netAmount ?? 0),
        taxAmount: Number(tx.taxAmount ?? 0),
        itemsCount: tx.itemsCount ?? 0,
        total: Number(tx.amount),
        status: tx.status,
        createdAt: tx.createdAt,
        metadata: tx.metadata,
        customer: tx.customer,
        seller: tx.seller, // Add seller object
        attachedMedia: tx.attachedMedia,
        mediaCount: tx.mediaCount,
        invoiceFolio: tx.invoiceFolio || null,
      }));
    } catch (error) {
      console.error('Error fetching sale notes:', error);
      throw error;
    }
  },

  async getSales(token?: string): Promise<Sale[]> {
    try {
      const response = await apiClient.get<{ data: RawTransaction[] }>('/transactions/sales', token);
      return (response.data || []).map((tx: RawTransaction) => ({
        id: tx.id,
        documentNumber: tx.documentNumber,
        invoiceFolio: tx.invoiceFolio || null,
        saleOrderDocumentNumber: tx.saleOrderDocumentNumber || null,
        amount: Number(tx.amount),
        netAmount: Number(tx.netAmount ?? 0),
        taxAmount: Number(tx.taxAmount ?? 0),
        itemsCount: tx.itemsCount ?? 0,
        customerName: tx.customerName || '-',
        sellerName: tx.sellerName || '-',
        createdAt: tx.createdAt,
        status: tx.status,
        metadata: tx.metadata,
        customer: tx.customer,
        seller: tx.seller,
        attachedMedia: tx.attachedMedia || [],
        mediaCount: (tx.attachedMedia || []).length,
      }));
    } catch (error) {
      console.error('Error fetching sales:', error);
      throw error;
    }
  },

  async getCreditNotes(token?: string): Promise<CreditNote[]> {
    try {
      const response = await apiClient.get<{ data: RawTransaction[] }>('/transactions/credit-notes', token);
      return (response.data || []).map((tx: RawTransaction) => ({
        id: tx.id,
        referenceDocument: tx.documentNumber,
        amount: Number(tx.amount),
        createdAt: tx.createdAt,
      }));
    } catch (error) {
      console.error('Error fetching credit notes:', error);
      throw error;
    }
  },
};
