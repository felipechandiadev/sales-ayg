import { Injectable } from '@nestjs/common';
import { User } from '../../user/domain/user.entity';
import { Seller } from '../domain/seller.entity';
import { CreateSellerService } from './create-seller.service';
import { UpdateCommissionCompleteService } from './update-commission-complete.service';
import { UpdateBankAccountsService } from './update-bank-accounts.service';

/**
 * SellerWriteService - Delegator for all write operations on sellers
 *
 * This service acts as a facade that delegates to individual use-case services.
 * Following the Single Responsibility Principle, each method delegates to a
 * specialized service implementing that specific use case.
 *
 * Use case services:
 * - CreateSellerService: Create seller from user
 * - UpdateCommissionCompleteService: Update commission type and percentage with history tracking
 * - UpdateBankAccountsService: Update seller bank account information
 */
@Injectable()
export class SellerWriteService {
  constructor(
    private readonly createSellerService: CreateSellerService,
    private readonly updateCommissionService: UpdateCommissionCompleteService,
    private readonly updateBankAccountsService: UpdateBankAccountsService,
  ) {}

  async createSeller(user: User): Promise<Seller> {
    return this.createSellerService.execute(user);
  }

  async updateCommission(sellerId: string, newCommission: number): Promise<Seller> {
    return this.updateCommissionService.execute(sellerId, undefined, newCommission);
  }

  async updateBankAccounts(sellerId: string, bankAccounts: any[]): Promise<any> {
    return this.updateBankAccountsService.execute(sellerId, bankAccounts);
  }
}
