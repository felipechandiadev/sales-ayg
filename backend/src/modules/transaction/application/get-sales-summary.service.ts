import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';

/**
 * Use Case: Get sales summary by date
 * Responsible for retrieving sales totals grouped by date
 */
@Injectable()
export class GetSalesSummaryService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(byDate: Date, userId?: string) {
    const qb = this.transactionRepo.createQueryBuilder('t');
    qb.select("DATE(t.createdAt)", 'date')
      .addSelect('SUM(t.amount)', 'total')
      .addSelect('COUNT(*)', 'count')
      .where('t.type = :type', { type: TransactionType.SALE })
      .andWhere('t.createdAt >= :start', { start: byDate.toISOString() });

    if (userId) {
      qb.andWhere('t.userId = :userId', { userId });
    }

    qb.groupBy("DATE(t.createdAt)");
    const rows = await qb.getRawMany();
    return rows.map((r) => ({
      date: r.date,
      total: parseFloat(r.total),
      count: parseInt(r.count, 10) || 0,
    }));
  }
}
