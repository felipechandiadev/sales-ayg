import { Injectable } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller } from '../domain/seller.entity';
import { CommissionCalculatorService, monthPeriod } from './commission-calculator.service';

/**
 * ListSellersService
 *
 * Use case: Retrieve all sellers with pagination.
 * Returns sellers with user and person details, normalizes commission values.
 * Agrega las métricas del mes (ventas, cobros, notas de venta) y la comisión, todo desde
 * CommissionCalculatorService para que coincida con el resto del sistema.
 *
 * @implements execute
 */
@Injectable()
export class ListSellersService {
  constructor(
    private readonly sellerRepository: SellerRepository,
    private readonly commissions: CommissionCalculatorService,
  ) {}

  async execute(limit?: number, offset?: number): Promise<Seller[]> {
    const query = this.sellerRepository.createQueryBuilder('seller')
      .leftJoinAndSelect('seller.user', 'user')
      .leftJoinAndSelect('user.person', 'person');

    if (limit) query.take(limit);
    if (offset) query.skip(offset);

    const sellers = await query.getMany();
    const results = await this.commissions.calculate(
      monthPeriod(),
      sellers.map((s) => s.user.id),
    );

    return sellers.map((seller) => {
      const commission = results.get(seller.user.id);
      return {
        ...seller,
        commissionPercentage: Number(seller.commissionPercentage) || 0,
        commissionHistory: (seller.commissionHistory || []).map((entry) => ({
          ...entry,
          oldCommission: Number(entry.oldCommission) || 0,
          newCommission: Number(entry.newCommission) || 0,
        })),
        monthlyVentas: commission?.grossSales ?? 0,
        monthlyCollected: commission?.grossCollected ?? 0,
        monthlySalesCount: commission?.salesCount ?? 0,
        commission,
      } as any;
    });
  }
}
