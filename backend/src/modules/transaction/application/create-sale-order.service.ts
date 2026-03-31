import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../domain/transaction.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { User } from '../../user/domain/user.entity';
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
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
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

  private getCustomerName(customer: Customer): string {
    if (customer.person?.businessName) {
      return customer.person.businessName;
    }
    const firstName = customer.person?.firstName || '';
    const lastName = customer.person?.lastName || '';
    return `${firstName} ${lastName}`.trim() || 'Cliente';
  }

  private getSellerName(seller: User | null): string {
    if (!seller || !seller.person) {
      return 'Vendedor desconocido';
    }
    if (seller.person.businessName) {
      return seller.person.businessName;
    }
    const firstName = seller.person.firstName || '';
    const lastName = seller.person.lastName || '';
    return `${firstName} ${lastName}`.trim() || 'Vendedor';
  }

  async execute(dto: CreateSaleOrderDto): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager) => {
      const customer = await manager.getRepository(Customer).findOne({ where: { id: dto.customerId }, relations: ['person'] });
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

      const savedTransaction = await manager.getRepository(Transaction).save(transaction);

      // Get seller information for notification
      const seller = await this.userRepo.findOne({
        where: { id: dto.userId },
        relations: ['person'],
      });

      const customerName = this.getCustomerName(customer);
      const sellerName = this.getSellerName(seller);

      // Emit event to notify admins
      this.eventEmitter.emit('sale-order.created', {
        transactionId: savedTransaction.id,
        customerId: dto.customerId,
        customerName,
        amount: dto.amount,
        sellerName,
      });

      console.log('[CreateSaleOrderService] Emitted sale-order.created event:', {
        transactionId: savedTransaction.id,
        customerId: dto.customerId,
        customerName,
        sellerName,
      });

      return savedTransaction;
    });
  }
}
