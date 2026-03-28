import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { Product } from '../../product/domain/product.entity';

/**
 * Use Case: Get transaction by ID
 * Responsible for retrieving a single transaction with full details
 */
@Injectable()
export class GetTransactionByIdService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  async execute(id: string) {
    const transaction = await this.transactionRepo.findOne({
      where: { id },
      relations: ['customer', 'user', 'debtCommitments', 'ledgerEntries'],
    });
    if (!transaction) throw new NotFoundException('Transacción no encontrada');

    if (transaction.metadata?.items && Array.isArray(transaction.metadata.items)) {
      for (const item of transaction.metadata.items) {
        try {
          if (item.productId) {
            const prod = await this.productRepo.findOne({
              where: { id: item.productId },
              relations: ['unit'],
            });
            if (prod) {
              (item as any).unit = { id: prod.unit?.id, name: prod.unit?.name, symbol: prod.unit?.symbol };
            } else {
              (item as any).unit = null;
            }
          }
        } catch (err) {
          (item as any).unit = null;
        }
      }
    }

    return transaction;
  }
}
