import { Controller, Get, Post, Body, Param, Patch, Query } from '@nestjs/common';
import { SellerService } from '../application/seller.service';
import { Seller } from '../domain/seller.entity';

@Controller('sellers')
export class SellerController {
  constructor(private readonly sellerService: SellerService) {}

  @Get()
  async findAll(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<Seller[]> {
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const offsetNum = offset ? parseInt(offset, 10) : undefined;
    return this.sellerService.findAll(limitNum, offsetNum);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<any> {
    return this.sellerService.findOne(id);
  }

  @Patch(':id/commission')
  async updateCommission(
    @Param('id') id: string,
    @Body('newCommission') newCommission: number
  ): Promise<Seller> {
    return this.sellerService.updateCommission(id, newCommission);
  }

  @Patch(':id/bank-accounts')
  async updateBankAccounts(
    @Param('id') id: string,
    @Body('bankAccounts') bankAccounts: any[]
  ): Promise<any> {
    return this.sellerService.updateBankAccounts(id, bankAccounts);
  }
}