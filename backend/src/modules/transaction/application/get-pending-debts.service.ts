import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { DebtStatus } from '@shared/enums/transaction.enums';

/**
 * Use Case: Get pending debts for a customer
 * Responsible for retrieving all pending payment commitments
 */
@Injectable()
export class GetPendingDebtsService {
  constructor(
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
  ) {}

  async execute(customerId: string) {
    // Only this customer's debts. Filtering by status alone returned every customer's debts.
    return await this.debtRepo.find({
      where: { status: DebtStatus.PENDING, transaction: { customerId } },
      relations: ['transaction', 'transaction.customer'],
      order: { dueDate: 'ASC' },
    });
  }
}
