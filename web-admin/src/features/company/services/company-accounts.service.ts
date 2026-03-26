import { apiClient } from '@/lib/api/client';
import type {
  CompanyBankAccount,
  CreateCompanyBankAccountDTO,
  UpdateCompanyBankAccountDTO,
} from '../types/company-accounts.types';

export const companyAccountsService = {
  async getCompanyAccounts(companyId: string): Promise<CompanyBankAccount[]> {
    return apiClient.get(`/companies/${companyId}/accounts`);
  },

  async getAccountById(companyId: string, accountId: string): Promise<CompanyBankAccount> {
    return apiClient.get(`/companies/${companyId}/accounts/${accountId}`);
  },

  async createAccount(
    companyId: string,
    data: CreateCompanyBankAccountDTO
  ): Promise<CompanyBankAccount> {
    return apiClient.post(`/companies/${companyId}/accounts`, data);
  },

  async updateAccount(
    companyId: string,
    accountId: string,
    data: UpdateCompanyBankAccountDTO
  ): Promise<CompanyBankAccount> {
    return apiClient.patch(`/companies/${companyId}/accounts/${accountId}`, data);
  },

  async deleteAccount(companyId: string, accountId: string): Promise<void> {
    return apiClient.delete(`/companies/${companyId}/accounts/${accountId}`);
  },
};
