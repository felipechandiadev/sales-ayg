import { Injectable } from '@nestjs/common';
import { Seller } from '../domain/seller.entity';
import { ListSellersService } from './list-sellers.service';
import { GetSellerByIdService } from './get-seller-by-id.service';

/**
 * SellerReadService - Delegator for all read operations on sellers
 *
 * This service acts as a facade that delegates to individual read use-case services.
 * Following the Single Responsibility Principle, each method delegates to a
 * specialized service implementing that specific use case.
 *
 * Use case services:
 * - ListSellersService: Get all sellers with pagination
 * - GetSellerByIdService: Get detailed seller information by ID
 */
@Injectable()
export class SellerReadService {
  constructor(
    private readonly listSellersService: ListSellersService,
    private readonly getSellerByIdService: GetSellerByIdService,
  ) {}

  async findAll(limit?: number, offset?: number): Promise<Seller[]> {
    return this.listSellersService.execute(limit, offset);
  }

  async findOne(id: string): Promise<any> {
    return this.getSellerByIdService.execute(id);
  }
}
