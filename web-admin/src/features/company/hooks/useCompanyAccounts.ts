'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getCompanyAccountsAction,
  createCompanyAccountAction,
  updateCompanyAccountAction,
  deleteCompanyAccountAction,
} from '../actions/company-accounts.action';
import type { CreateCompanyBankAccountDTO, UpdateCompanyBankAccountDTO } from '../types/company-accounts.types';

export function useCompanyAccounts(companyId: string) {
  return useQuery({
    queryKey: ['company-accounts', companyId],
    queryFn: () => getCompanyAccountsAction(companyId),
  });
}

export function useCreateCompanyAccount(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateCompanyBankAccountDTO) =>
      createCompanyAccountAction(companyId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-accounts', companyId] });
    },
  });
}

export function useUpdateCompanyAccount(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ accountId, data }: { accountId: string; data: UpdateCompanyBankAccountDTO }) =>
      updateCompanyAccountAction(companyId, accountId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-accounts', companyId] });
    },
  });
}

export function useDeleteCompanyAccount(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (accountId: string) =>
      deleteCompanyAccountAction(companyId, accountId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-accounts', companyId] });
    },
  });
}
