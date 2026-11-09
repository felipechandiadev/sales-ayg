import { Logger, Injectable } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller } from '../domain/seller.entity';
import { DataSource } from 'typeorm';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { DateTimeUtil } from '@shared/utils/date-time.util';

const logger = new Logger('ListSellersService');

/**
 * ListSellersService
 *
 * Use case: Retrieve all sellers with pagination.
 * Returns sellers with user and person details, normalizes commission values.
 * Calcula métricas mensuales: ventas, recaudos, cantidad de notas de venta del mes.
 *
 * @implements execute
 */
@Injectable()
export class ListSellersService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly dataSource: DataSource,
  ) {}

  async execute(limit?: number, offset?: number): Promise<Seller[]> {
    const query = this.sellerRepository.createQueryBuilder('seller')
      .leftJoinAndSelect('seller.user', 'user')
      .leftJoinAndSelect('user.person', 'person');

    if (limit) query.take(limit);
    if (offset) query.skip(offset);

    const sellers = await query.getMany();

    // Calcular métricas mensuales para cada vendedor
    return await Promise.all(sellers.map(seller => this.enrichSellerWithMonthlyMetrics(seller)));
  }

  /**
   * Enriquecer vendedor con métricas mensuales
   */
  private async enrichSellerWithMonthlyMetrics(seller: Seller): Promise<Seller> {
    try {
      const transactionRepo = this.dataSource.getRepository(Transaction);
      
      // Obtener inicio y fin del mes actual
      const now = DateTimeUtil.now();
      const startOfMonth = now.startOf('month');
      const endOfMonth = now.endOf('month');

      logger.log(`[ListSellersService] Calculating metrics for seller ${seller.id} (${seller.user?.userName})`);
      logger.log(`[ListSellersService] Month range: ${startOfMonth.toISO()} to ${endOfMonth.toISO()}`);

      // Obtener todas las transacciones del vendedor en el mes
      const transactions = await transactionRepo
        .createQueryBuilder('t')
        .where('t.userId = :userId', { userId: seller.user.id })
        .andWhere('t.createdAt >= :startDate', { startDate: startOfMonth.toJSDate() })
        .andWhere('t.createdAt <= :endDate', { endDate: endOfMonth.toJSDate() })
        .andWhere('t.isVoided = false')
        .getMany();

      logger.log(`[ListSellersService] Found ${transactions.length} transactions for seller ${seller.user?.userName}`);

      // Calcular métricas
      const saleTransactions = transactions.filter(t => t.type === TransactionType.SALE);
const paymentTransactions = transactions.filter(t => t.type === TransactionType.CUSTOMER_PAYMENT);

      const monthlyVentas = saleTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      const monthlyCollected = paymentTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      const monthlySalesCount = saleTransactions.length;

      logger.log(`[ListSellersService] Metrics: sales=${saleTransactions.length}, ventas=$${monthlyVentas}, collected=$${monthlyCollected}`);

      return {
        ...seller,
        commissionPercentage: Number(seller.commissionPercentage) || 0,
        commissionHistory: (seller.commissionHistory || []).map(entry => ({
          ...entry,
          oldCommission: Number(entry.oldCommission) || 0,
          newCommission: Number(entry.newCommission) || 0,
        })),
        monthlyVentas,
        monthlyCollected,
        monthlySalesCount,
      } as any;
    } catch (error) {
      logger.error(`Error calculating monthly metrics for seller ${seller.id}:`, error);
      // Retornar vendedor sin métricas en caso de error
      return {
        ...seller,
        commissionPercentage: Number(seller.commissionPercentage) || 0,
        commissionHistory: (seller.commissionHistory || []).map(entry => ({
          ...entry,
          oldCommission: Number(entry.oldCommission) || 0,
          newCommission: Number(entry.newCommission) || 0,
        })),
        monthlyVentas: 0,
        monthlyCollected: 0,
        monthlySalesCount: 0,
      } as any;
    }
  }
}
