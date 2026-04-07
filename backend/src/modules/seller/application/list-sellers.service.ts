import { Injectable } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller } from '../domain/seller.entity';

/**
 * ListSellersService
 *
 * Use case: Retrieve all sellers with pagination.
 * Returns sellers with user and person details, normalizes commission values.
 *
 * @implements execute
 */
@Injectable()
export class ListSellersService {
  constructor(private readonly sellerRepository: SellerRepository) {}

  async execute(limit?: number, offset?: number): Promise<Seller[]> {
    const query = this.sellerRepository.createQueryBuilder('seller')
      .leftJoinAndSelect('seller.user', 'user')
      .leftJoinAndSelect('user.person', 'person');

    if (limit) query.take(limit);
    if (offset) query.skip(offset);

    const sellers = await query.getMany();

    return sellers.map(seller => ({
      ...seller,
      commissionPercentage: Number(seller.commissionPercentage) || 0,
      commissionHistory: (seller.commissionHistory || []).map(entry => ({
        ...entry,
        oldCommission: Number(entry.oldCommission) || 0,
        newCommission: Number(entry.newCommission) || 0,
      })),
      monthlyVentas: 0, // TODO: Calcular desde transacciones del mes
      monthlyCollected: 0, // TODO: Calcular desde pagos del mes
      monthlySalesCount: 0, // TODO: Calcular número de transacciones del mes
    }));
  }
}
