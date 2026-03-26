'use server';

import { companyAccountsService } from '../services/company-accounts.service';
import type { CreateCompanyBankAccountDTO, UpdateCompanyBankAccountDTO } from '../types/company-accounts.types';

export async function getCompanyAccountsAction(companyId: string) {
  try {
    return await companyAccountsService.getCompanyAccounts(companyId);
  } catch (error) {
    throw new Error(`Failed to fetch company accounts: ${error}`);
  }
}

export async function createCompanyAccountAction(
  companyId: string,
  data: CreateCompanyBankAccountDTO
) {
  try {
    return await companyAccountsService.createAccount(companyId, data);
  } catch (error) {
    throw new Error(`Failed to create account: ${error}`);
  }
}

export async function updateCompanyAccountAction(
  companyId: string,
  accountId: string,
  data: UpdateCompanyBankAccountDTO
) {
  try {
    return await companyAccountsService.updateAccount(companyId, accountId, data);
  } catch (error) {
    throw new Error(`Failed to update account: ${error}`);
  }
}

export async function deleteCompanyAccountAction(
  companyId: string,
  accountId: string
) {
  try {
    await companyAccountsService.deleteAccount(companyId, accountId);
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to delete account: ${error}`);
  }
}
