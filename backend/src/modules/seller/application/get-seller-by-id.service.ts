import { Customer } from '@modules/customer/domain/customer.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { DataSource } from 'typeorm';
import { CommissionCalculatorService, monthPeriod } from './commission-calculator.service';
import { CommissionHistoryService } from './commission-history.service';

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
    private readonly commissions: CommissionCalculatorService,
    private readonly history: CommissionHistoryService,
  ) {}

  async execute(id: string): Promise<unknown> {
    const seller = await this.sellerRepository.findOne({
      where: { id },
      relations: ['user', 'user.person'],
    });

    if (!seller) {
      throw new NotFoundException(`Seller with ID ${id} not found`);
    }

    const customers = await this.dataSource.getRepository(Customer).find({
      where: { assignedSeller: { id: seller.id } },
      relations: ['person'],
    });

    const assignedCustomers = customers.map((c) => ({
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
      commissionPlanId: seller.commissionPlanId ?? null,
      commissionHistory: (await this.history.forSellers([seller.id])).get(seller.id) ?? [],
      bankAccounts: seller.user.person?.bankAccounts || [],
      assignedCustomers,
      ...(await this.getMonthlyMetrics(seller.user.id)),
      createdAt: seller.createdAt,
      updatedAt: seller.updatedAt,
    };
  }

  /** Métricas del mes en curso y comisión, calculadas por CommissionCalculatorService. */
  private async getMonthlyMetrics(userId: string) {
    const commission = await this.commissions.calculateForUser(userId, monthPeriod());
    return {
      monthlyVentas: commission?.grossSales ?? 0,
      monthlyCollected: commission?.grossCollected ?? 0,
      monthlySalesCount: commission?.salesCount ?? 0,
      commission,
    };
  }
}
