import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DateTimeUtil } from '@shared/utils/date-time.util';

@Injectable()
export class AccountingListener {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  async onJournalEntryCreated(payload: {
    accountId: string;
    debit: number;
    credit: number;
    referenceType: string;
    referenceId: string;
    documentNumber: string;
  }) {
    // Emit audit event for accounting records with Santiago timezone
    this.eventEmitter.emitAsync('accounting.entry_created', {
      accountId: payload.accountId,
      referenceId: payload.referenceId,
      timestamp: DateTimeUtil.now().toISO(),
    });
  }

  async onAccountBalanceUpdated(payload: {
    accountId: string;
    previousBalance: number;
    newBalance: number;
    reason: string;
  }) {
    // Log balance changes for audit trail
    console.log(`Account ${payload.accountId} balance updated:`, {
      from: payload.previousBalance,
      to: payload.newBalance,
      reason: payload.reason,
    });
  }
}
