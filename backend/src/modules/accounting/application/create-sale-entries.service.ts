import { Injectable, BadRequestException } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { JournalEntryRepository } from '../infrastructure/journal-entry.repository';
import { JournalEntry } from '../domain/journal-entry.entity';

/**
 * CreateSaleEntriesService
 *
 * Use case: Create accounting entries for a sale transaction.
 * Generates three entries: Accounts Receivable debit, Revenue credit, IVA credit.
 * Maintains double-entry bookkeeping principle.
 *
 * @implements execute
 */
@Injectable()
export class CreateSaleEntriesService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly journalEntryRepository: JournalEntryRepository,
  ) {}

  async execute(
    saleId: string,
    customerId: string,
    amount: number,
    ivaAmount: number,
  ): Promise<JournalEntry[]> {
    const arAccount = await this.accountRepository.findByCode('1.1.01');
    const revenueAccount = await this.accountRepository.findByCode('4.1.01');
    const ivaAccount = await this.accountRepository.findByCode('2.1.01');

    if (!arAccount || !revenueAccount || !ivaAccount) {
      throw new BadRequestException('Plan de cuentas incompleto');
    }

    const entries: JournalEntry[] = [];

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
}
