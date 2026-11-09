import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';

export const DEFAULT_PAGE_SIZE = 100;
export const MAX_PAGE_SIZE = 500;

/**
 * Use Case: List transactions, newest first, one page at a time.
 * Returns the page and the total count so clients can paginate.
 */
@Injectable()
export class ListAllTransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(limit = DEFAULT_PAGE_SIZE, offset = 0) {
    const [data, total] = await this.transactionRepo.findAndCount({
      relations: ['customer', 'user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
    return { data, total, limit, offset };
  }
}
