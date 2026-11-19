import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Seller } from './domain/seller.entity';
import { CommissionChange } from './domain/commission-change.entity';
import { SellerGoal } from './domain/seller-goal.entity';
import { SellerRepository } from './infrastructure/seller.repository';
import { CreateSellerService } from './application/create-seller.service';
import { CommissionCalculatorService } from './application/commission-calculator.service';
import { CommissionHistoryService } from './application/commission-history.service';
import { UpdateCommissionCompleteService } from './application/update-commission-complete.service';
import { UpdateBankAccountsService } from './application/update-bank-accounts.service';
import { ListSellersService } from './application/list-sellers.service';
import { GetSellerByIdService } from './application/get-seller-by-id.service';
import { SellerController } from './presentation/seller.controller';
import { SellerGoalController } from './presentation/seller-goal.controller';
import { GoalProgressService } from './application/goal-progress.service';
import { GoalMilestoneService } from './application/goal-milestone.service';
import { SellerGoalService } from './application/seller-goal.service';

/**
 * SellerModule
 *
 * Feature module for seller management.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - CreateSellerService
 * - CommissionCalculatorService (regla única de cálculo de comisión)
 * - CommissionHistoryService (historial auditable de cambios)
 * - SellerGoalService, GoalProgressService, GoalMilestoneService (metas mensuales y su avance)
 * - UpdateCommissionCompleteService (atomic type + percentage)
 * - UpdateBankAccountsService
 * - ListSellersService
 * - GetSellerByIdService
 */
@Module({
  imports: [TypeOrmModule.forFeature([Seller, CommissionChange, SellerGoal])],
  controllers: [SellerController, SellerGoalController],
  providers: [
    SellerRepository,
    CreateSellerService,
    CommissionCalculatorService,
    CommissionHistoryService,
    GoalProgressService,
    GoalMilestoneService,
    SellerGoalService,
    UpdateCommissionCompleteService,
    UpdateBankAccountsService,
    ListSellersService,
    GetSellerByIdService,
  ],
  exports: [
    SellerRepository,
    CreateSellerService,
    CommissionCalculatorService,
    CommissionHistoryService,
    GoalProgressService,
    GoalMilestoneService,
    SellerGoalService,
    UpdateCommissionCompleteService,
    UpdateBankAccountsService,
    ListSellersService,
    GetSellerByIdService,
  ],
})
export class SellerModule {}
