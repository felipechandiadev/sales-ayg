import { Logger, Controller, Get, Post, Body, Param, Patch, Query, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { DataSource } from 'typeorm';
import { CreateSellerService } from '../application/create-seller.service';
import { ListSellersService } from '../application/list-sellers.service';
import { GetSellerByIdService } from '../application/get-seller-by-id.service';
import { UpdateCommissionService } from '../application/update-commission.service';
import { UpdateCommissionTypeService } from '../application/update-commission-type.service';
import { UpdateCommissionCompleteService } from '../application/update-commission-complete.service';
import { UpdateBankAccountsService } from '../application/update-bank-accounts.service';
import { UpdateCommissionDTO } from '../application/dto/update-commission.dto';
import { Seller } from '../domain/seller.entity';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { TransactionType } from '@shared/enums/transaction.enums';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

const logger = new Logger('SellerController');

@Controller('sellers')
@Roles(UserRole.ADMIN)
export class SellerController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly createSellerService: CreateSellerService,
    private readonly listSellersService: ListSellersService,
    private readonly getSellerByIdService: GetSellerByIdService,
    private readonly updateCommissionService: UpdateCommissionService,
    private readonly updateCommissionTypeService: UpdateCommissionTypeService,
    private readonly updateCommissionCompleteService: UpdateCommissionCompleteService,
    private readonly updateBankAccountsService: UpdateBankAccountsService,
  ) {}

  @Get()
  async findAll(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<Seller[]> {
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const offsetNum = offset ? parseInt(offset, 10) : undefined;
    return this.listSellersService.execute(limitNum, offsetNum);
  }

  /** Perfil del vendedor autenticado. Va antes de `:id`; la app del vendedor solo conoce su id de usuario. */
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get('me')
  async findMine(@CurrentUser() user: AuthContext): Promise<any> {
    const seller = await this.dataSource
      .getRepository(Seller)
      .findOne({ where: { user: { id: user.userId } }, relations: ['user'] });
    if (!seller) throw new NotFoundException('No tienes un perfil de vendedor');
    return this.getSellerByIdService.execute(seller.id);
  }

  // A seller may read only their own profile; ADMIN may read any.
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthContext): Promise<any> {
    if (user.role !== UserRole.ADMIN) {
      const seller = await this.dataSource.getRepository(Seller).findOne({ where: { id }, relations: ['user'] });
      if (!seller || seller.user?.id !== user.userId) {
        throw new ForbiddenException('No puedes ver el perfil de otro vendedor');
      }
    }
    return this.getSellerByIdService.execute(id);
  }

  @Patch(':id/commission')
  async updateCommission(
    @Param('id') id: string,
    @Body('newCommission') newCommission: number
  ): Promise<Seller> {
    return this.updateCommissionService.execute(id, newCommission);
  }

  @Patch(':id/commission-type')
  async updateCommissionType(
    @Param('id') id: string,
    @Body('commissionType') commissionType: string
  ): Promise<Seller> {
    return this.updateCommissionTypeService.execute(id, commissionType as any);
  }

  @Patch(':id/commission-complete')
  async updateCommissionComplete(
    @Param('id') id: string,
    @Body() data: UpdateCommissionDTO
  ): Promise<Seller> {
    return this.updateCommissionCompleteService.execute(
      id,
      data.commissionType,
      data.commissionPercentage,
    );
  }

  @Patch(':id/bank-accounts')
  async updateBankAccounts(
    @Param('id') id: string,
    @Body('bankAccounts') bankAccounts: any[]
  ): Promise<any> {
    return this.updateBankAccountsService.execute(id, bankAccounts);
  }

  /**
   * DEBUGGING ENDPOINT - Retorna información de debugging sobre transacciones del vendedor
   * GET /sellers/:sellerId/debug-metrics
   */
  @Get(':sellerId/debug-metrics')
  async debugMetrics(@Param('sellerId') sellerId: string): Promise<any> {
    try {
      // Obtener vendedor
      const seller = await this.getSellerByIdService.execute(sellerId);
      const userId = seller.id; // El seller.id es el user.id del vendedor
      
      logger.log(`[SellerController DEBUG] Getting transactions for seller user: ${userId}`);

      const transactionRepo = this.dataSource.getRepository(Transaction);
      
      // Obtener TODAS las transacciones del vendedor (sin filtro de mes)
      const allTransactions = await transactionRepo
        .createQueryBuilder('t')
        .where('t.userId = :userId', { userId })
        .orderBy('t.createdAt', 'DESC')
        .getMany();

      logger.log(`[SellerController DEBUG] Total transactions found: ${allTransactions.length}`);

      // Obtener transacciones del mes actual
      const now = DateTimeUtil.now();
      const startOfMonth = now.startOf('month');
      const endOfMonth = now.endOf('month');

      const monthTransactions = await transactionRepo
        .createQueryBuilder('t')
        .where('t.userId = :userId', { userId })
        .andWhere('t.createdAt >= :startDate', { startDate: startOfMonth.toJSDate() })
        .andWhere('t.createdAt <= :endDate', { endDate: endOfMonth.toJSDate() })
        .andWhere('t.isVoided = false')
        .getMany();

      logger.log(`[SellerController DEBUG] Month transactions: ${monthTransactions.length}`);

      // Calcular métricas
      const salesCount = monthTransactions.filter(t => t.type === TransactionType.SALE).length;
      const paymentsCount = monthTransactions.filter(t => t.type === TransactionType.CUSTOMER_PAYMENT).length;
      const monthlyVentas = monthTransactions
        .filter(t => t.type === TransactionType.SALE)
        .reduce((sum, t) => sum + (t.amount || 0), 0);
      const monthlyCollected = monthTransactions
        .filter(t => t.type === TransactionType.CUSTOMER_PAYMENT)
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      return {
        seller: {
          id: seller.id,
          userName: seller.userName,
          commissionPercentage: seller.commissionPercentage,
        },
        debug: {
          monthRange: {
            start: startOfMonth.toISO(),
            end: endOfMonth.toISO(),
          },
          totalTransactions: allTransactions.length,
          recentTransactions: allTransactions.slice(0, 5).map(t => ({
            id: t.id,
            type: t.type,
            amount: t.amount,
            createdAt: t.createdAt,
            isVoided: t.isVoided,
          })),
          monthMetrics: {
            totalInMonth: monthTransactions.length,
            salesCount,
            paymentsCount,
            monthlyVentas,
            monthlyCollected,
            voidedCount: monthTransactions.filter(t => t.isVoided).length,
          },
        },
      };
    } catch (error) {
      logger.error('[SellerController DEBUG] Error:', error);
      return {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      };
    }
  }
}