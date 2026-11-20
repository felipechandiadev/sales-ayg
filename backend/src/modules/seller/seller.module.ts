import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Seller } from './domain/seller.entity';
import { CommissionChange } from './domain/commission-change.entity';
import { SellerGoal } from './domain/seller-goal.entity';
import { CommissionPlan, CommissionTier } from './domain/commission-plan.entity';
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
import { CommissionPlanController } from './presentation/commission-plan.controller';
import { CommissionPlanService } from './application/commission-plan.service';
import { CommissionDashboardController } from './presentation/commission-dashboard.controller';
import { CommissionDashboardService } from './application/commission-dashboard.service';
import { GoalAlertService } from './application/goal-alert.service';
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
  imports: [TypeOrmModule.forFeature([Seller, CommissionChange, SellerGoal, CommissionPlan, CommissionTier])],
  controllers: [SellerController, SellerGoalController, CommissionPlanController, CommissionDashboardController],
  providers: [
    SellerRepository,
    CreateSellerService,
    CommissionCalculatorService,
    CommissionHistoryService,
    GoalProgressService,
    GoalMilestoneService,
    SellerGoalService,
    CommissionPlanService,
    CommissionDashboardService,
    GoalAlertService,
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
    CommissionPlanService,
    CommissionDashboardService,
    GoalAlertService,
    UpdateCommissionCompleteService,
    UpdateBankAccountsService,
    ListSellersService,
    GetSellerByIdService,
  ],
})
export class SellerModule {}
