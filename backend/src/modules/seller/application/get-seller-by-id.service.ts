import { Logger, Injectable, NotFoundException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { DataSource } from 'typeorm';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { DateTimeUtil } from '@shared/utils/date-time.util';

const logger = new Logger('GetSellerByIdService');

/**
 * GetSellerByIdService
 *
 * Use case: Retrieve detailed seller information by ID.
 * Includes personal data, commission history, assigned customers, and bank accounts.
 * Enriches assigned customers with relationship information.
 *
 * @implements execute
 */
@Injectable()
export class GetSellerByIdService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly dataSource: DataSource,
  ) {}

  async execute(id: string): Promise<any> {
    const seller = await this.sellerRepository.findOne({
      where: { id },
      relations: ['user', 'user.person'],
    });

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${id} not found`);
    }

    const customers = await this.dataSource.getRepository('Customer').find({
      where: { assignedSeller: { id: seller.id } },
      relations: ['person'],
    });

    const assignedCustomers = customers.map((c: any) => ({
      id: c.id,
      name: c.person?.businessName || `${c.person?.firstName || ''} ${c.person?.lastName || ''}`.trim() || 'N/A',
      totalSales: 0,
      lastSaleDate: null,
    }));

    return {
      id: seller.id,
      person: {
        firstName: seller.user.person?.firstName || '',
        lastName: seller.user.person?.lastName || '',
        businessName: seller.user.person?.businessName || '',
        documentType: seller.user.person?.documentType,
        documentNumber: seller.user.person?.documentNumber,
        email: seller.user.person?.email || seller.user.mail,
        phoneNumber: seller.user.person?.phone,
        region: seller.user.person?.region,
        commune: seller.user.person?.commune,
        address: seller.user.person?.address,
      },
      userName: seller.user.userName,
      commissionType: seller.commissionType || 'SALES',
      commissionPercentage: Number(seller.commissionPercentage) || 0,
      commissionHistory: (seller.commissionHistory || []).map(entry => ({
        oldCommission: Number(entry.oldCommission) || 0,
        newCommission: Number(entry.newCommission) || 0,
        oldCommissionType: entry.oldCommissionType,
        newCommissionType: entry.newCommissionType,
        date: entry.date,
      })),
      bankAccounts: seller.user.person?.bankAccounts || [],
      assignedCustomers,
      ...await this.getMonthlyMetrics(seller.user.id),
      createdAt: seller.createdAt,
      updatedAt: seller.updatedAt,
    };
  }

  /**
   * Calcular métricas mensuales del vendedor
   */
  private async getMonthlyMetrics(userId: string): Promise<{
    monthlyVentas: number;
    monthlyCollected: number;
    monthlySalesCount: number;
  }> {
    try {
      const transactionRepo = this.dataSource.getRepository(Transaction);
      
      // Obtener inicio y fin del mes actual
      const now = DateTimeUtil.now();
      const startOfMonth = now.startOf('month');
      const endOfMonth = now.endOf('month');

      logger.log(`[GetSellerByIdService] Calculating metrics for user ${userId}`);
      logger.log(`[GetSellerByIdService] Month range: ${startOfMonth.toISO()} to ${endOfMonth.toISO()}`);

      // Obtener todas las transacciones del vendedor en el mes
      const transactions = await transactionRepo
        .createQueryBuilder('t')
        .where('t.userId = :userId', { userId })
        .andWhere('t.createdAt >= :startDate', { startDate: startOfMonth.toJSDate() })
        .andWhere('t.createdAt <= :endDate', { endDate: endOfMonth.toJSDate() })
        .andWhere('t.isVoided = false')
        .getMany();

      logger.log(`[GetSellerByIdService] Found ${transactions.length} transactions for user ${userId}`);

      // Calcular métricas
      const saleTransactions = transactions.filter(t => t.type === TransactionType.SALE);
      const paymentTransactions = transactions.filter(t => t.type === TransactionType.CUSTOMER_PAYMENT);

      const monthlyVentas = saleTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      const monthlyCollected = paymentTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      const monthlySalesCount = saleTransactions.length;

      logger.log(`[GetSellerByIdService] Metrics: sales=${saleTransactions.length}, ventas=$${monthlyVentas}, collected=$${monthlyCollected}`);

      return {
        monthlyVentas,
        monthlyCollected,
        monthlySalesCount,
      };
    } catch (error) {
      logger.error(`Error calculating monthly metrics for user ${userId}:`, error);
      return {
        monthlyVentas: 0,
        monthlyCollected: 0,
        monthlySalesCount: 0,
      };
    }
  }
}
