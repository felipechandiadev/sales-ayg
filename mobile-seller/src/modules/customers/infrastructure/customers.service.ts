import { apiClient } from '@lib/apiClient';
import { Customer, GetCustomersParams } from '../domain/customer.model';

export const customersService = {
  async getCustomers(params?: GetCustomersParams) {
    const queryParams = new URLSearchParams();
    
    if (params?.search) {
      queryParams.append('search', params.search);
    }
    if (params?.limit) {
      queryParams.append('limit', String(params.limit));
    }
    if (params?.offset) {
      queryParams.append('offset', String(params.offset));
    }

    const queryString = queryParams.toString();
    const url = `/customers${queryString ? '?' + queryString : ''}`;
    
    return apiClient.get<Customer[]>(url);
  },

  async getCustomer(id: string) {
    return apiClient.get<Customer>(`/customers/${id}`);
  },

  async createCustomer(data: any) {
    return apiClient.post<Customer>('/customers', data);
  },

  async updateCustomer(id: string, data: any) {
    return apiClient.patch<Customer>(`/customers/${id}`, data);
  },

  async deleteCustomer(id: string) {
    return apiClient.delete(`/customers/${id}`);
  },
};
