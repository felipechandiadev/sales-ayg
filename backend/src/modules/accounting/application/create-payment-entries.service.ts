import { Injectable, BadRequestException } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { JournalEntryRepository } from '../infrastructure/journal-entry.repository';
import { JournalEntry } from '../domain/journal-entry.entity';

/**
 * CreatePaymentEntriesService
 *
 * Use case: Create accounting entries for a customer payment.
 * Generates two entries: Cash debit, Accounts Receivable credit.
 * Records the reduction of AR when customer pays.
 *
 * @implements execute
 */
@Injectable()
export class CreatePaymentEntriesService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly journalEntryRepository: JournalEntryRepository,
  ) {}

  async execute(
    paymentId: string,
    customerId: string,
    amount: number,
  ): Promise<JournalEntry[]> {
    const arAccount = await this.accountRepository.findByCode('1.1.01');
    const cashAccount = await this.accountRepository.findByCode('1.1.02');

    if (!arAccount || !cashAccount) {
      throw new BadRequestException('Plan de cuentas incompleto');
    }

    const entries: JournalEntry[] = [];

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
}
