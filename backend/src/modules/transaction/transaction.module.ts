import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './domain/transaction.entity';
import { DebtCommitment } from './domain/debt-commitment.entity';
import { Ledger } from './domain/ledger.entity';
import { Customer } from '../customer/domain/customer.entity';
import { Product } from '../product/domain/product.entity';
import { TransactionService } from './application/transaction.service';
import { TransactionRepository } from './infrastructure/transaction.repository';
import { DebtCommitmentRepository } from './infrastructure/debt-commitment.repository';
import { LedgerRepository } from './infrastructure/ledger.repository';
import { TransactionController } from './presentation/transaction.controller';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Transaction,
            DebtCommitment,
            Ledger,
            Customer,
            Product,
        ]),
    ],
    controllers: [TransactionController],
    providers: [
        TransactionService,
        TransactionRepository,
        DebtCommitmentRepository,
        LedgerRepository,
    ],
    exports: [TransactionService],
})
export class TransactionModule {}
