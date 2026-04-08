import { Injectable, Logger } from '@nestjs/common';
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
  private readonly logger = new Logger('GetPendingPaymentsSummaryService');

  constructor(
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
  ) {}

  async execute(userId?: string) {
    this.logger.log(`[execute] Starting with userId: ${userId}`);
    
    const query = this.debtRepo.createQueryBuilder('dc')
      .leftJoinAndSelect('dc.transaction', 'transaction')
      .leftJoinAndSelect('transaction.customer', 'customer')
      .leftJoinAndSelect('customer.person', 'person')
      .where('dc.status = :status', { status: DebtStatus.PENDING });
    
    // Filter by userId if provided (only show debts for this seller's sales)
    if (userId) {
      query.andWhere('transaction.userId = :userId', { userId });
    }
    
    const debtCommitments = await query.getMany();
    this.logger.log(`[execute] Found ${debtCommitments.length} debt commitments for userId: ${userId}`);

    const grouped = new Map<string, { customerId: string; customerName: string; totalPending: number; nextDue?: Date }>();

    for (const dc of debtCommitments) {
      if (!dc.transaction?.customer) continue;

      const customerId = dc.transaction.customer.id;
      const customerPerson = (dc.transaction as any).customer?.person;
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
