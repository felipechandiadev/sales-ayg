import { Injectable } from '@nestjs/common';
import { SellerRepository } from '../infrastructure/seller.repository';
import { Seller } from '../domain/seller.entity';
import { User } from '../../user/domain/user.entity';

/**
 * CreateSellerService
 *
 * Use case: Create a new seller record from a user.
 * Initializes with 0% commission and empty commission history.
 *
 * @implements execute
 */
@Injectable()
export class CreateSellerService {
  constructor(private readonly sellerRepository: SellerRepository) {}

  async execute(user: User): Promise<Seller> {
    const seller = this.sellerRepository.create({
      user,
      commissionPercentage: 0,
      commissionHistory: [],
    });
    return this.sellerRepository.save(seller);
  }
}
