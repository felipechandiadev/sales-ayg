import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { DebtStatus } from '@shared/enums/transaction.enums';

/**
 * Use Case: Get pending commitments for a specific customer
 * Responsible for retrieving all pending or partially paid debt commitments
 * for a customer, associated with the current seller's sales
 */
@Injectable()
export class GetPendingCommitmentsByCustomerService {
  private readonly logger = new Logger('GetPendingCommitmentsByCustomerService');

  constructor(
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
  ) {}

  /**
   * Get all pending commitments for a customer (filter by seller)
   * @param customerId - Customer ID to filter by
   * @param userId - Seller ID (only show sales from this seller)
   */
  async execute(customerId: string, userId?: string) {
    this.logger.log(
      `[execute] Getting pending commitments for customerId: ${customerId}, userId: ${userId}`,
    );

    const query = this.debtRepo.createQueryBuilder('dc')
      .leftJoinAndSelect('dc.transaction', 'transaction')
      .leftJoinAndSelect('transaction.customer', 'customer')
      .leftJoinAndSelect('customer.person', 'person')
      .where('dc.status = :status', { status: DebtStatus.PENDING })
      .andWhere('transaction.customerId = :customerId', { customerId });

    // Filter by userId (seller) if provided
    if (userId) {
      query.andWhere('transaction.userId = :userId', { userId });
      this.logger.log(`[execute] Filtering by seller userId: ${userId}`);
    }

    const commitments = await query
      .orderBy('dc.dueDate', 'ASC')
      .getMany();

    this.logger.log(
      `[execute] Found ${commitments.length} pending commitments for customerId: ${customerId}`,
    );

    // Map to response format
    return commitments.map(dc => ({
      id: dc.id,
      amount: dc.amount,
      dueDate: dc.dueDate,
      status: dc.status,
      paymentMethod: dc.paymentMethod,
      referenceNumber: dc.referenceNumber,
      transactionId: dc.transactionId,
      transactionDocumentNumber: dc.transaction?.documentNumber,
      customerName: (dc.transaction?.customer?.person?.businessName || 
        `${dc.transaction?.customer?.person?.firstName || ''} ${dc.transaction?.customer?.person?.lastName || ''}`.trim()) || 
        'Unknown',
    }));
  }
}
