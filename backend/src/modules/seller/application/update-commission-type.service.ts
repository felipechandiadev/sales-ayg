import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller, CommissionType, CommissionHistoryEntry } from '../domain/seller.entity';
import { TimestampUtil } from '@shared/utils/date-time.util';

/**
 * UpdateCommissionTypeService
 *
 * Use case: Update seller commission type (SALES ↔ COLLECTION)
 * Maintains audit history for tracking type changes over time.
 * Timestamps are stored in Santiago, Chile timezone.
 *
 * @implements execute
 */
@Injectable()
export class UpdateCommissionTypeService {
  constructor(private readonly sellerRepository: SellerRepository) {}

  async execute(sellerId: string, newCommissionType: CommissionType): Promise<Seller> {
    // Validate input
    if (!Object.values(CommissionType).includes(newCommissionType)) {
      throw new BadRequestException(`Invalid commission type: ${newCommissionType}`);
    }

    const seller = await this.sellerRepository.findOneBy({ id: sellerId });
    if (!seller) {
      throw new NotFoundException('Seller not found');
    }

    // No change needed
    if (seller.commissionType === newCommissionType) {
      return seller;
    }

    // Initialize history if not present
    seller.commissionHistory = seller.commissionHistory || [];

    // Record type change
    const entry: CommissionHistoryEntry = {
      date: TimestampUtil.now(),
      oldCommissionType: seller.commissionType,
      newCommissionType,
      oldCommission: seller.commissionPercentage,
      newCommission: seller.commissionPercentage,
    };

    seller.commissionHistory.push(entry);
    seller.commissionType = newCommissionType;

    return this.sellerRepository.save(seller);
  }
}
