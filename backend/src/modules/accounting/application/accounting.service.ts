import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { JournalEntryRepository } from '../infrastructure/journal-entry.repository';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import { Account } from '../domain/account.entity';
import { JournalEntry } from '../domain/journal-entry.entity';

@Injectable()
export class AccountingService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly journalEntryRepository: JournalEntryRepository,
  ) {}

  async initializePlanOfAccounts(): Promise<Account[]> {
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

  async createJournalEntry(dto: CreateJournalEntryDto): Promise<JournalEntry> {
    if (dto.debit !== dto.credit) {
      throw new BadRequestException('Débitos y Créditos deben ser iguales');
    }

    const account = await this.accountRepository.findOne({
      where: { id: dto.accountId },
    });
    if (!account) throw new NotFoundException('Account not found');

    const entry = this.journalEntryRepository.create({
      ...dto,
      account,
    });
    const saved = await this.journalEntryRepository.save(entry);

    const newBalance = account.balance + (dto.debit - dto.credit);
    await this.accountRepository.updateBalance(account.id, newBalance);

    return saved;
  }

  async createSaleEntries(
    saleId: string,
    customerId: string,
    amount: number,
    ivaAmount: number,
  ): Promise<JournalEntry[]> {
    const arAccount = await this.accountRepository.findByCode('1.1.01');
    const revenueAccount = await this.accountRepository.findByCode('4.1.01');
    const ivaAccount = await this.accountRepository.findByCode('4.2.01');

    if (!arAccount || !revenueAccount || !ivaAccount) {
      throw new BadRequestException('Plan de cuentas incompleto');
    }

    const entries = [];

    const entry1 = this.journalEntryRepository.create({
      account: arAccount,
      debit: amount + ivaAmount,
      credit: 0,
      description: `Venta a cliente ${customerId}`,
      referenceType: 'SALE',
      referenceId: saleId,
      documentNumber: `VTA-${Date.now()}`,
    });
    entries.push(await this.journalEntryRepository.save(entry1));

    const entry2 = this.journalEntryRepository.create({
      account: revenueAccount,
      debit: 0,
      credit: amount,
      description: 'Ingresos venta',
      referenceType: 'SALE',
      referenceId: saleId,
      documentNumber: `VTA-${Date.now()}`,
    });
    entries.push(await this.journalEntryRepository.save(entry2));

    const entry3 = this.journalEntryRepository.create({
      account: ivaAccount,
      debit: 0,
      credit: ivaAmount,
      description: 'IVA 19%',
      referenceType: 'SALE',
      referenceId: saleId,
      documentNumber: `VTA-${Date.now()}`,
    });
    entries.push(await this.journalEntryRepository.save(entry3));

    return entries;
  }

  async createPaymentEntries(
    paymentId: string,
    customerId: string,
    amount: number,
  ): Promise<JournalEntry[]> {
    const arAccount = await this.accountRepository.findByCode('1.1.01');
    const cashAccount = await this.accountRepository.findByCode('1.1.02');

    if (!arAccount || !cashAccount) {
      throw new BadRequestException('Plan de cuentas incompleto');
    }

    const entries = [];

    const entry1 = this.journalEntryRepository.create({
      account: cashAccount,
      debit: amount,
      credit: 0,
      description: `Cobro de cliente ${customerId}`,
      referenceType: 'PAYMENT',
      referenceId: paymentId,
      documentNumber: `PAY-${Date.now()}`,
    });
    entries.push(await this.journalEntryRepository.save(entry1));

    const entry2 = this.journalEntryRepository.create({
      account: arAccount,
      debit: 0,
      credit: amount,
      description: 'Reducción AR por cobro',
      referenceType: 'PAYMENT',
      referenceId: paymentId,
      documentNumber: `PAY-${Date.now()}`,
    });
    entries.push(await this.journalEntryRepository.save(entry2));

    return entries;
  }

  async reverseEntries(referenceId: string): Promise<void> {
    const entries = await this.journalEntryRepository.findByReference(
      'SALE',
      referenceId,
    );
    for (const entry of entries) {
      await this.journalEntryRepository.softDelete(entry.id);
      const account = entry.account;
      const newBalance = account.balance - (entry.debit - entry.credit);
      await this.accountRepository.updateBalance(account.id, newBalance);
    }
  }

  async getAccountBalance(accountId: string): Promise<number> {
    const account = await this.accountRepository.findOne({
      where: { id: accountId },
    });
    return account?.balance || 0;
  }

  async getAllAccounts(): Promise<Account[]> {
    return this.accountRepository.findActive();
  }

  async getEntryByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<JournalEntry[]> {
    return this.journalEntryRepository.findByReference(referenceType, referenceId);
  }
}
