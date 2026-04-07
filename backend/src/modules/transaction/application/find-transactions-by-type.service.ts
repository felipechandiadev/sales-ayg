import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';

/**
 * Use Case: Find transactions by type
 * Responsible for retrieving transactions filtered by their type
 * Optionally filter by userId (vendedor)
 */
@Injectable()
export class FindTransactionsByTypeService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(type: TransactionType, userId?: string) {
    const where: any = { type };
    
    // Add userId filter if provided
    if (userId) {
      where.userId = userId;
    }

    return await this.transactionRepo.find({
      where,
      relations: ['customer', 'user'],
      order: { createdAt: 'DESC' },
    });
  }
}
