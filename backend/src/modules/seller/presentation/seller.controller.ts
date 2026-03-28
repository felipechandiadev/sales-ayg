import { Controller, Get, Post, Body, Param, Patch, Query } from '@nestjs/common';
import { CreateSellerService } from '../application/create-seller.service';
import { ListSellersService } from '../application/list-sellers.service';
import { GetSellerByIdService } from '../application/get-seller-by-id.service';
import { UpdateCommissionService } from '../application/update-commission.service';
import { UpdateBankAccountsService } from '../application/update-bank-accounts.service';
import { Seller } from '../domain/seller.entity';

@Controller('sellers')
export class SellerController {
  constructor(
    private readonly createSellerService: CreateSellerService,
    private readonly listSellersService: ListSellersService,
    private readonly getSellerByIdService: GetSellerByIdService,
    private readonly updateCommissionService: UpdateCommissionService,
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

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<any> {
    return this.getSellerByIdService.execute(id);
  }

  @Patch(':id/commission')
  async updateCommission(
    @Param('id') id: string,
    @Body('newCommission') newCommission: number
  ): Promise<Seller> {
    return this.updateCommissionService.execute(id, newCommission);
  }

  @Patch(':id/bank-accounts')
  async updateBankAccounts(
    @Param('id') id: string,
    @Body('bankAccounts') bankAccounts: any[]
  ): Promise<any> {
    return this.updateBankAccountsService.execute(id, bankAccounts);
  }
}