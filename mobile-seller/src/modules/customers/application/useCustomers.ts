'use client';

import { useQuery } from '@tanstack/react-query';
import { customersService } from '../infrastructure/customers.service';
import { Customer } from '../domain/customer.model';

const PAGE_SIZE = 10;

interface UseCustomersParams {
  search?: string;
  page?: number;
}

export function useCustomers({ search, page = 1 }: UseCustomersParams = {}) {
  const offset = (page - 1) * PAGE_SIZE;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customers', search, page],
    queryFn: async () => {
      const response = await customersService.getCustomers({
        search,
        limit: PAGE_SIZE,
        offset,
      });

      // Backend retorna un array simple vía response.data, calculamos los metadatos aquí
      const result = response.data || [];
      const total = result.length;
      const totalPages = Math.ceil(total / PAGE_SIZE);

      return {
        data: result,
        total,
        page,
        pageSize: PAGE_SIZE,
        totalPages,
      };
    },
  });

  return {
    customers: data?.data || [],
    total: data?.total || 0,
    page: data?.page || 1,
    pageSize: data?.pageSize || PAGE_SIZE,
    totalPages: data?.totalPages || 0,
    isLoading,
    error,
    refetch,
  };
}
