import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Seller } from './domain/seller.entity';
import { SellerRepository } from './infrastructure/seller.repository';
import { CreateSellerService } from './application/create-seller.service';
import { UpdateCommissionService } from './application/update-commission.service';
import { UpdateCommissionTypeService } from './application/update-commission-type.service';
import { UpdateCommissionCompleteService } from './application/update-commission-complete.service';
import { UpdateBankAccountsService } from './application/update-bank-accounts.service';
import { ListSellersService } from './application/list-sellers.service';
import { GetSellerByIdService } from './application/get-seller-by-id.service';
import { SellerController } from './presentation/seller.controller';

/**
 * SellerModule
 *
 * Feature module for seller management.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - CreateSellerService
 * - UpdateCommissionService (percentage only)
 * - UpdateCommissionTypeService (type only)
 * - UpdateCommissionCompleteService (atomic type + percentage)
 * - UpdateBankAccountsService
 * - ListSellersService
 * - GetSellerByIdService
 */
@Module({
  imports: [TypeOrmModule.forFeature([Seller])],
  controllers: [SellerController],
  providers: [
    SellerRepository,
    CreateSellerService,
    UpdateCommissionService,
    UpdateCommissionTypeService,
    UpdateCommissionCompleteService,
    UpdateBankAccountsService,
    ListSellersService,
    GetSellerByIdService,
  ],
  exports: [
    SellerRepository,
    CreateSellerService,
    UpdateCommissionService,
    UpdateCommissionTypeService,
    UpdateCommissionCompleteService,
    UpdateBankAccountsService,
    ListSellersService,
    GetSellerByIdService,
  ],
})
export class SellerModule {}
