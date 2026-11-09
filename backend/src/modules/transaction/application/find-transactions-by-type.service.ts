import { Logger, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';

const logger = new Logger('FindTransactionsByTypeService');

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
    const query = this.transactionRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.customer', 'customer')
      .leftJoinAndSelect('customer.person', 'customerPerson')
      .leftJoinAndSelect('t.user', 'user')
      .leftJoinAndSelect('user.person', 'userPerson')
      .where('t.type = :type', { type })
      .orderBy('t.createdAt', 'DESC');

    // Add userId filter if provided
    if (userId) {
      query.andWhere('t.userId = :userId', { userId });
    }

    const result = await query.getMany();
    
    logger.log('[FindTransactionsByTypeService] Found transactions:', {
      type,
      userId,
      count: result.length,
      transactions: result.map(t => ({
        id: t.id,
        documentNumber: t.documentNumber,
        userId: (t as any).userId,
        hasUser: !!(t as any).user,
        hasUserPerson: !!(t as any).user?.person,
        userName: (t as any).user?.userName,
        userFirstName: (t as any).user?.person?.firstName,
        userLastName: (t as any).user?.person?.lastName,
      }))
    });

    return result;
  }
}
