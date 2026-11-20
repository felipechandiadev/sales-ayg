import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommissionStatement, CommissionStatementLine } from './domain/commission-statement.entity';
import { SellerModule } from '../seller/seller.module';
import { TransactionModule } from '../transaction/transaction.module';
import { CommissionStatementService } from './application/commission-statement.service';
import { CommissionStatementExportService } from './application/commission-statement-export.service';
import { CommissionStatementController } from './presentation/commission-statement.controller';

/**
 * CommissionStatementModule
 *
 * Liquidación mensual de comisiones de los vendedores. Usa el motor de comisiones (SellerModule) y la
 * numeración de documentos y el libro mayor (TransactionModule).
 */
@Module({
  imports: [TypeOrmModule.forFeature([CommissionStatement, CommissionStatementLine]), SellerModule, TransactionModule],
  controllers: [CommissionStatementController],
  providers: [CommissionStatementService, CommissionStatementExportService],
  exports: [CommissionStatementService],
})
export class CommissionStatementModule {}
