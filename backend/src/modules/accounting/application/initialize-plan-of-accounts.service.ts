import { Injectable } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { Account } from '../domain/account.entity';

/**
 * InitializePlanOfAccountsService
 *
 * Use case: Initialize the chart of accounts with standard accounting structure.
 * Creates ASSET, LIABILITY, EQUITY, REVENUE, and EXPENSE accounts if they don't exist.
 *
 * @implements execute
 */
@Injectable()
export class InitializePlanOfAccountsService {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(): Promise<Account[]> {
    const accounts = [
      // Activos
      {
        code: '1.1.01',
        name: 'Cuentas por Cobrar',
        type: 'ASSET',
        normalBalance: 'DEBIT',
      },
      { code: '1.1.02', name: 'Efectivo', type: 'ASSET', normalBalance: 'DEBIT' },
      // Pasivos
      {
        code: '2.1.01',
        name: 'Cuentas por Pagar',
        type: 'LIABILITY',
        normalBalance: 'CREDIT',
      },
      // Capital
      {
        code: '3.1.01',
        name: 'Capital',
        type: 'EQUITY',
        normalBalance: 'CREDIT',
      },
      // Ingresos
      {
        code: '4.1.01',
        name: 'Ventas',
        type: 'REVENUE',
        normalBalance: 'CREDIT',
      },
      {
        code: '4.2.01',
        name: 'IVA Débito',
        type: 'REVENUE',
        normalBalance: 'CREDIT',
      },
      // Gastos
      {
        code: '5.1.01',
        name: 'Costo de Ventas',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
      },
    ];

    const created: Account[] = [];
    for (const accountData of accounts) {
      const existing = await this.accountRepository.findByCode(accountData.code);
      if (!existing) {
        const account = this.accountRepository.create({
          code: accountData.code,
          name: accountData.name,
          type: accountData.type as 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE',
          normalBalance: accountData.normalBalance as 'DEBIT' | 'CREDIT',
        });
        created.push(await this.accountRepository.save(account));
      }
    }
    return created;
  }
}
