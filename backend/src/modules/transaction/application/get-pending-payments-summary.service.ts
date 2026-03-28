import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { DebtStatus } from '@shared/enums/transaction.enums';

/**
 * Use Case: Get pending payments summary
 * Responsible for generating a summary of all pending payments by customer
 */
@Injectable()
export class GetPendingPaymentsSummaryService {
  constructor(
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
  ) {}

  async execute() {
    const debtCommitments = await this.debtRepo.find({
      where: { status: DebtStatus.PENDING as any },
      relations: ['transaction', 'transaction.customer', 'transaction.customer.person'],
    });

    const grouped = new Map<string, { customerId: string; customerName: string; totalPending: number; nextDue?: Date }>();

    for (const dc of debtCommitments) {
      if (!dc.transaction?.customer) continue;

      const customerId = dc.transaction.customer.id;
      const customerPerson = (dc.transaction.customer as any).person;
      const customerName =
        (customerPerson?.businessName || `${customerPerson?.firstName || ''} ${customerPerson?.lastName || ''}`.trim()) ||
        'Unknown';

      if (!grouped.has(customerId)) {
        grouped.set(customerId, { customerId, customerName, totalPending: 0, nextDue: dc.dueDate || null });
      }

      const entry = grouped.get(customerId)!;
      entry.totalPending += dc.amount || 0;

      if (dc.dueDate && (!entry.nextDue || new Date(dc.dueDate) < new Date(entry.nextDue))) {
        entry.nextDue = dc.dueDate;
      }
    }

    return Array.from(grouped.values());
  }
}
