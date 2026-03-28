import { Injectable } from '@nestjs/common';
import { SellerReadService } from './seller-read.service';
import { SellerWriteService } from './seller-write.service';
import { Seller } from '../domain/seller.entity';
import { User } from '../../user/domain/user.entity';

/**
 * SellerService - Main aggregator for all seller operations
 *
 * This service acts as the primary facade for all seller-related operations,
 * delegating to specialized read and write services. It maintains backward
 * compatibility while enabling focused use-case implementations.
 *
 * Delegators:
 * - SellerWriteService: Handles all write operations (create, update)
 * - SellerReadService: Handles all read/query operations
 *
 * Write Operations (Seller Management):
 * - createSeller: Create seller from user
 * - updateCommission: Update seller commission with history
 * - updateBankAccounts: Update bank account information
 *
 * Read Operations (Seller Queries):
 * - findAll: Get all sellers with pagination
 * - findOne: Get detailed seller information with customers
 */
@Injectable()
export class SellerService {
  constructor(
    private readonly readService: SellerReadService,
    private readonly writeService: SellerWriteService,
  ) {}

  // ============================================================================
  // WRITE OPERATIONS - Seller Management
  // ============================================================================

  /**
   * Create a new seller from a user
   * Initializes with 0% commission and empty commission history
   * @param user User entity to create seller from
   * @returns Promise<Seller> with created seller
   */
  async createSeller(user: User): Promise<Seller> {
    return this.writeService.createSeller(user);
  }

  /**
   * Update seller commission percentage
   * Records commission change in history for audit trail
   * @param sellerId ID of the seller
   * @param newCommission New commission percentage
   * @returns Promise<Seller> with updated commission
   */
  async updateCommission(sellerId: string, newCommission: number): Promise<Seller> {
    return this.writeService.updateCommission(sellerId, newCommission);
  }

  /**
   * Update seller bank account information
   * Updates through the user's person record
   * @param sellerId ID of the seller
   * @param bankAccounts Array of bank account objects
   * @returns Promise with seller ID and updated bank accounts
   */
  async updateBankAccounts(sellerId: string, bankAccounts: any[]): Promise<any> {
    return this.writeService.updateBankAccounts(sellerId, bankAccounts);
  }

  // ============================================================================
  // READ OPERATIONS - Seller Queries
  // ============================================================================

  /**
   * Get all sellers with optional pagination
   * Returns sellers with normalized commission values
   * @param limit Optional limit for pagination
   * @param offset Optional offset for pagination
   * @returns Promise<Seller[]> with all sellers
   */
  async findAll(limit?: number, offset?: number): Promise<Seller[]> {
    return this.readService.findAll(limit, offset);
  }

  /**
   * Get detailed seller information by ID
   * Includes personal data, commission history, assigned customers, bank accounts
   * @param id Seller ID
   * @returns Promise with comprehensive seller details
   */
  async findOne(id: string): Promise<any> {
    return this.readService.findOne(id);
  }
}