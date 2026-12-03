import { Audit } from '@modules/audit/application/audit.decorator';
import type { PersonBankAccount } from '@modules/person/domain/person.entity';
import { Controller, Get, Body, Param, Patch, Query, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { DataSource } from 'typeorm';
import { CreateSellerService } from '../application/create-seller.service';
import { ListSellersService } from '../application/list-sellers.service';
import { GetSellerByIdService } from '../application/get-seller-by-id.service';
import { UpdateCommissionCompleteService } from '../application/update-commission-complete.service';
import { UpdateBankAccountsService } from '../application/update-bank-accounts.service';
import { UpdateCommissionDTO } from '../application/dto/update-commission.dto';
import { Seller } from '../domain/seller.entity';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('sellers')
@Roles(UserRole.ADMIN)
export class SellerController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly createSellerService: CreateSellerService,
    private readonly listSellersService: ListSellersService,
    private readonly getSellerByIdService: GetSellerByIdService,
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
  async findMine(@CurrentUser() user: AuthContext): Promise<unknown> {
    const seller = await this.dataSource
      .getRepository(Seller)
      .findOne({ where: { user: { id: user.userId } }, relations: ['user'] });
    if (!seller) throw new NotFoundException('No tienes un perfil de vendedor');
    return this.getSellerByIdService.execute(seller.id);
  }

  // A seller may read only their own profile; ADMIN may read any.
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthContext): Promise<unknown> {
    if (user.role !== UserRole.ADMIN) {
      const seller = await this.dataSource.getRepository(Seller).findOne({ where: { id }, relations: ['user'] });
      if (!seller || seller.user?.id !== user.userId) {
        throw new ForbiddenException('No puedes ver el perfil de otro vendedor');
      }
    }
    return this.getSellerByIdService.execute(id);
  }

  @Audit({ action: 'seller.commission_change', entityType: 'Seller', fields: ['commissionType', 'commissionPercentage', 'commissionPlanId', 'reason'] })
  @Patch(':id/commission-complete')
  async updateCommissionComplete(
    @Param('id') id: string,
    @Body() data: UpdateCommissionDTO,
    @CurrentUser() user: AuthContext,
  ): Promise<Seller> {
    return this.updateCommissionCompleteService.execute(id, {
      commissionType: data.commissionType,
      commissionPercentage: data.commissionPercentage,
      commissionPlanId: data.commissionPlanId,
      reason: data.reason,
      changedByUserId: user.userId,
    });
  }

  @Audit({ action: 'seller.bank_accounts_change', entityType: 'Seller' })
  @Patch(':id/bank-accounts')
  async updateBankAccounts(
    @Param('id') id: string,
    @Body('bankAccounts') bankAccounts: PersonBankAccount[]
  ): Promise<unknown> {
    return this.updateBankAccountsService.execute(id, bankAccounts);
  }
}
