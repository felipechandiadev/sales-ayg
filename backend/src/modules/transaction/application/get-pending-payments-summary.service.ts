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
    
    // Use eager loading from Transaction -> Customer -> Person -> User (seller)
    const query = this.debtRepo.createQueryBuilder('dc')
      .leftJoinAndSelect('dc.transaction', 'transaction')
      .leftJoinAndSelect('transaction.customer', 'customer')
      .leftJoinAndSelect('customer.person', 'person')
      .leftJoinAndSelect('transaction.user', 'seller')
      .leftJoinAndSelect('seller.person', 'sellerPerson')
      .where('dc.status = :status', { status: DebtStatus.PENDING });
    
    // Filter by userId if provided (only show debts for this seller's sales)
    if (userId) {
      query.andWhere('transaction.userId = :userId', { userId });
      this.logger.log(`[execute] Filtering by userId: ${userId}`);
    } else {
      this.logger.log(`[execute] No userId filter - returning all debts`);
    }
    
    const debtCommitments = await query.orderBy('dc.createdAt', 'DESC').getMany();
    this.logger.log(`[execute] Found ${debtCommitments.length} debt commitments`);
    
    if (debtCommitments.length === 0) {
      this.logger.warn(`[execute] No debt commitments found. Raw query would have returned SQL result.`);
    }

    // Return one row per debt commitment (not grouped)
    const result = debtCommitments.map((dc) => {
      const customerId = dc.transaction?.customer?.id || 'unknown';
      const customerPerson = (dc.transaction as any)?.customer?.person;
      const customerName =
        (customerPerson?.businessName || `${customerPerson?.firstName || ''} ${customerPerson?.lastName || ''}`.trim()) ||
        'Unknown';

      const sellerPerson = (dc.transaction as any)?.user?.person;
      const sellerName =
        (sellerPerson?.businessName ||
          `${sellerPerson?.firstName || ''} ${sellerPerson?.lastName || ''}`.trim()) ||
        'Sin vendedor';

      const invoiceFolio = (dc.transaction as any)?.invoiceFolio || null;
      const documentNumber = (dc.transaction as any)?.documentNumber || null;

      return {
        id: dc.id, // Use debt commitment ID as row ID
        customerId,
        customerName,
        sellerName,
        saleFolio: invoiceFolio || documentNumber,
        totalPending: dc.amount || 0,
        nextDue: dc.dueDate ? new Date(dc.dueDate).toISOString().split('T')[0] : undefined,
        status: dc.status,
        debtCommitmentId: dc.id, // Include for reference
        documentNumber: dc.documentNumber, // Add the new field
      };
    });

    this.logger.log(`[execute] Returning ${result.length} individual commitments: ${JSON.stringify(result.slice(0, 2))}`);
    return result;
  }
}
