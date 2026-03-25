import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Seller } from './domain/seller.entity';
import { SellerService } from './application/seller.service';
import { SellerRepository } from './infrastructure/seller.repository';
import { SellerController } from './presentation/seller.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Seller])],
  controllers: [SellerController],
  providers: [SellerService, SellerRepository],
  exports: [SellerService, SellerRepository],
})
export class SellerModule {}
