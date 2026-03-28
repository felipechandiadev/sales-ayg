import { Injectable, NotFoundException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller } from '../domain/seller.entity';
import { TimestampUtil } from '@shared/utils/date-time.util';

/**
 * UpdateCommissionService
 *
 * Use case: Update seller commission percentage with audit history.
 * Maintains commission history for tracking changes over time.
 * Timestamps are stored in Santiago, Chile timezone.
 *
 * @implements execute
 */
@Injectable()
export class UpdateCommissionService {
  constructor(private readonly sellerRepository: SellerRepository) {}

  async execute(sellerId: string, newCommission: number): Promise<Seller> {
    const seller = await this.sellerRepository.findOneBy({ id: sellerId });
    if (!seller) throw new NotFoundException('Seller not found');

    seller.commissionHistory = seller.commissionHistory || [];
    seller.commissionHistory.push({
      date: TimestampUtil.now(),
      oldCommission: seller.commissionPercentage,
      newCommission,
    });
    seller.commissionPercentage = newCommission;
    return this.sellerRepository.save(seller);
  }
}
