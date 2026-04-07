import { apiClient } from '@/lib/api/client';
import { BACKEND_API_URL } from '@/lib/config';

export interface Venta {
  id: string;
  documentNumber: string;
  clienteNombre: string;
  monto: number;
  fecha: string;
  status: string;
}

function getCustomerName(transaction: any): string {
  if (transaction.customer?.person?.firstName) {
    const first = transaction.customer.person.firstName || '';
    const last = transaction.customer.person.lastName || '';
    return `${first} ${last}`.trim();
  }
  if (transaction.customer?.person?.businessName) {
    return transaction.customer.person.businessName;
  }
  if (transaction.customer?.businessName) {
    return transaction.customer.businessName;
  }
  if (transaction.customer?.firstName) {
    const first = transaction.customer.firstName || '';
    const last = transaction.customer.lastName || '';
    return `${first} ${last}`.trim();
  }
  return 'N/A';
}

export const ventasService = {
  async getMisVentas(token?: string): Promise<Venta[]> {
    try {
      const url = `${BACKEND_API_URL}/transactions/sales`;
      const response = await apiClient.get<{ data: any[] }>(url, token);
      
      return (response.data || []).map((tx: any) => ({
        id: tx.id,
        documentNumber: tx.documentNumber,
        clienteNombre: getCustomerName(tx),
        monto: Number(tx.amount),
        fecha: tx.createdAt,
        status: tx.status,
      }));
    } catch (error) {
      console.error('Error fetching ventas:', error);
      throw error;
    }
  },
};
