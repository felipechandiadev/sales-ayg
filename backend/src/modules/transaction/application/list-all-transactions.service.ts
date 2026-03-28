import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';

/**
 * Use Case: List all transactions
 * Responsible for retrieving all transactions with their related data
 */
@Injectable()
export class ListAllTransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute() {
    return await this.transactionRepo.find({
      relations: ['customer', 'user'],
      order: { createdAt: 'DESC' },
    });
  }
}
