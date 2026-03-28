import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { TransactionType, TransactionStatus } from '@shared/enums/transaction.enums';

/**
 * Use Case: Create a sale order (quotation/estimate)
 * Responsible for creating a sale order transaction that can later be converted
 */
@Injectable()
export class CreateSaleOrderService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly dataSource: DataSource,
  ) {}

  private async generateDocumentNumber(prefix: string, manager: EntityManager): Promise<string> {
    const lastTransaction = await manager.getRepository(Transaction).createQueryBuilder('t')
      .where('t.documentNumber LIKE :prefix', { prefix: `${prefix}-%` })
      .orderBy('t.createdAt', 'DESC')
      .getOne();

    let sequence = 1;
    if (lastTransaction) {
      const lastNumber = parseInt(lastTransaction.documentNumber.split('-')[1], 10);
      sequence = lastNumber + 1;
    }

    return `${prefix}-${String(sequence).padStart(6, '0')}`;
  }

  async execute(dto: CreateSaleOrderDto): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager) => {
      const customer = await manager.getRepository(Customer).findOne({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException('Cliente no encontrado');

      const documentNumber = await this.generateDocumentNumber('NV', manager);

      const transaction = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.SALE_ORDER,
        status: TransactionStatus.OPEN,
        customerId: dto.customerId,
        userId: dto.userId,
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        metadata: dto.metadata,
      });

      return await manager.getRepository(Transaction).save(transaction);
    });
  }
}
