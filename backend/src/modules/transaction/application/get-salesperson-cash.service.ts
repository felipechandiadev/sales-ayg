import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType, TransactionStatus } from '@shared/enums/transaction.enums';
import { DateTimeUtil } from '@shared/utils/date-time.util';

/**
 * Use Case: Get salesperson cash summary
 * Responsible for retrieving all cash transactions by salesperson
 * Returns dates in Santiago, Chile timezone
 */
@Injectable()
export class GetSalespersonCashService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute() {
    const transactions = await this.transactionRepo.find({
      where: [
        { type: TransactionType.SALE, status: TransactionStatus.PAID },
        { type: TransactionType.CUSTOMER_PAYMENT },
        { type: TransactionType.CASH_SETTLEMENT },
      ],
      relations: ['user', 'user.person'],
      order: { createdAt: 'DESC' },
    });

    return transactions.map((t) => {
      const personName = t.user?.person ? `${t.user.person.firstName} ${t.user.person.lastName || ''}` : t.user?.userName || 'Unknown';
      return {
        id: t.id,
        userId: t.userId,
        vendor: personName.trim(),
        amount: t.amount,
        date: DateTimeUtil.format(t.createdAt, 'dd/MM/yyyy'),
        createdAt: t.createdAt.toISOString(),
        status: t.status,
      };
    });
  }
}
