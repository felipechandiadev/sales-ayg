import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './domain/transaction.entity';
import { DocumentNumberSequence } from './domain/document-number-sequence.entity';
import { DebtCommitment } from './domain/debt-commitment.entity';
import { Ledger } from './domain/ledger.entity';
import { QuotationTransformation } from './domain/quotation-transformation.entity';
import { Customer } from '../customer/domain/customer.entity';
import { Product } from '../product/domain/product.entity';
import { User } from '../user/domain/user.entity';
import { TransactionService } from './application/transaction.service';
import { TransactionReadService } from './application/transaction-read.service';
import { TransactionWriteService } from './application/transaction-write.service';
import { CreateSaleOrderService } from './application/create-sale-order.service';
import { CreateSaleService } from './application/create-sale.service';
import { CreatePaymentService } from './application/create-payment.service';
import { VoidTransactionService } from './application/void-transaction.service';
import { CreateCreditNoteService } from './application/create-credit-note.service';
import { ConvertQuotationToSaleService } from './application/convert-quotation-to-sale.service';
import { GetCustomerStatementService } from './application/get-customer-statement.service';
import { ListAllTransactionsService } from './application/list-all-transactions.service';
import { FindTransactionsByTypeService } from './application/find-transactions-by-type.service';
import { GetTransactionByIdService } from './application/get-transaction-by-id.service';
import { GetPendingDebtsService } from './application/get-pending-debts.service';
import { GetPendingPaymentsSummaryService } from './application/get-pending-payments-summary.service';
import { GetSalesSummaryService } from './application/get-sales-summary.service';
import { GetSalespersonCashService } from './application/get-salesperson-cash.service';
import { TransactionRepository } from './infrastructure/transaction.repository';
import { DebtCommitmentRepository } from './infrastructure/debt-commitment.repository';
import { LedgerRepository } from './infrastructure/ledger.repository';
import { QuotationTransformationRepository } from './infrastructure/quotation-transformation.repository';
import { TransactionController } from './presentation/transaction.controller';
import { UserModule } from '../user/user.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Transaction,
            DocumentNumberSequence,
            DebtCommitment,
            Ledger,
            QuotationTransformation,
            Customer,
            Product,
            User,
        ]),
        UserModule,
    ],
    controllers: [TransactionController],
    providers: [
        // Aggregator services
        TransactionService,
        TransactionReadService,
        TransactionWriteService,
        // Write use case services
        CreateSaleOrderService,
        CreateSaleService,
        CreatePaymentService,
        VoidTransactionService,
        CreateCreditNoteService,
        ConvertQuotationToSaleService,
        // Read use case services
        GetCustomerStatementService,
        ListAllTransactionsService,
        FindTransactionsByTypeService,
        GetTransactionByIdService,
        GetPendingDebtsService,
        GetPendingPaymentsSummaryService,
        GetSalesSummaryService,
        GetSalespersonCashService,
        // Infrastructure
        TransactionRepository,
        DebtCommitmentRepository,
        LedgerRepository,
        QuotationTransformationRepository,
    ],
    exports: [
        TransactionService,
        TransactionReadService,
        TransactionWriteService,
        CreateSaleOrderService,
        CreateSaleService,
        CreatePaymentService,
        VoidTransactionService,
        CreateCreditNoteService,
        ConvertQuotationToSaleService,
        GetCustomerStatementService,
        ListAllTransactionsService,
        FindTransactionsByTypeService,
        GetTransactionByIdService,
        GetPendingDebtsService,
        GetPendingPaymentsSummaryService,
        GetSalesSummaryService,
        GetSalespersonCashService,
        LedgerRepository,
        QuotationTransformationRepository,
    ],
})
export class TransactionModule {}
