import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';

/**
 * Use Case: Find transactions by type
 * Responsible for retrieving transactions filtered by their type
 */
@Injectable()
export class FindTransactionsByTypeService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(type: TransactionType) {
    return await this.transactionRepo.find({
      where: { type },
      relations: ['customer', 'user'],
      order: { createdAt: 'DESC' },
    });
  }
}
