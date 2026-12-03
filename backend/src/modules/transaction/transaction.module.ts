import { SellerModule } from '../seller/seller.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './domain/transaction.entity';
import { DocumentNumberSequence } from './domain/document-number-sequence.entity';
import { DebtCommitment } from './domain/debt-commitment.entity';
import { Ledger } from './domain/ledger.entity';
import { CashSettlement } from './domain/cash-settlement.entity';
import { CashSettlementService } from './application/cash-settlement.service';
import { CashSettlementController } from './presentation/cash-settlement.controller';
import { Customer } from '../customer/domain/customer.entity';
import { Product } from '../product/domain/product.entity';
import { User } from '../user/domain/user.entity';
import { Media } from '../media/domain/media.entity';
import { TransactionService } from './application/transaction.service';
import { TransactionReadService } from './application/transaction-read.service';
import { TransactionWriteService } from './application/transaction-write.service';
import { CreateSaleOrderService } from './application/create-sale-order.service';
import { CreateSaleService } from './application/create-sale.service';
import { ConvertSaleOrderToSaleService } from './application/convert-sale-order-to-sale.service';
import { CreatePaymentService } from './application/create-payment.service';
import { VoidTransactionService } from './application/void-transaction.service';
import { CreateCreditNoteService } from './application/create-credit-note.service';
import { GenerateTransactionPdfService } from './application/generate-transaction-pdf.service';
import { PdfGeneratorService } from '@shared/services/pdf-generator.service';
import { DocumentNumberService } from './application/document-number.service';

import { GetCustomerStatementService } from './application/get-customer-statement.service';
import { ListAllTransactionsService } from './application/list-all-transactions.service';
import { FindTransactionsByTypeService } from './application/find-transactions-by-type.service';
import { ListTransactionsPageService } from './application/list-transactions-page.service';
import { GetTransactionByIdService } from './application/get-transaction-by-id.service';
import { GetPendingDebtsService } from './application/get-pending-debts.service';
import { GetPendingPaymentsSummaryService } from './application/get-pending-payments-summary.service';
import { GetSalesSummaryService } from './application/get-sales-summary.service';
import { GetSalespersonCashService } from './application/get-salesperson-cash.service';

import { AttachMediaToSaleOrderService } from './application/attach-media-to-sale-order.service';
import { GetSaleOrderMediaService } from './application/get-sale-order-media.service';
import { DeleteSaleOrderMediaService } from './application/delete-sale-order-media.service';
import { GetPendingCommitmentsByCustomerService } from './application/get-pending-commitments-by-customer.service';
import { ExportSaleOrdersExcelService } from './application/export-sale-orders-excel.service';

import { TransactionRepository } from './infrastructure/transaction.repository';
import { DebtCommitmentRepository } from './infrastructure/debt-commitment.repository';
import { LedgerRepository } from './infrastructure/ledger.repository';

import { TransactionController } from './presentation/transaction.controller';
import { SaleOrdersController } from './presentation/sale-orders.controller';
import { SalesController } from './presentation/sales.controller';
import { TransactionAccessService } from './application/transaction-access.service';
import { CashFlowService } from './application/reports/cash-flow.service';
import { SalespersonAnalyticsService } from './application/reports/salesperson-analytics.service';
import { AnalyticsController } from './presentation/analytics.controller';
import { Payment } from '../payments/domain/payment.entity';
import { Seller } from '../seller/domain/seller.entity';
import { UserModule } from '../user/user.module';
import { MediaModule } from '../media/media.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Transaction,
            DocumentNumberSequence,
            DebtCommitment,
            Ledger,
            CashSettlement,
            Customer,
            Product,
            User,
            Media,
            Payment,
            Seller,
        ]),
        UserModule,
        MediaModule,
        SellerModule,
    ],
    controllers: [CashSettlementController, SaleOrdersController, SalesController, TransactionController, AnalyticsController],
    providers: [
        CashSettlementService,
        // Aggregator services
        TransactionService,
        TransactionReadService,
        TransactionWriteService,
        // Write use case services
        CreateSaleOrderService,
        CreateSaleService,
        ConvertSaleOrderToSaleService,
        CreatePaymentService,
        VoidTransactionService,
        CreateCreditNoteService,
        // Read use case services
        GetCustomerStatementService,
        ListAllTransactionsService,
        FindTransactionsByTypeService,
        ListTransactionsPageService,
        GetTransactionByIdService,
        GetPendingDebtsService,
        GetPendingPaymentsSummaryService,
        GetPendingCommitmentsByCustomerService,
        GetSalesSummaryService,
        GetSalespersonCashService,
        // Media use case services
        AttachMediaToSaleOrderService,
        GetSaleOrderMediaService,
        DeleteSaleOrderMediaService,
        // Export services
        ExportSaleOrdersExcelService,
        GenerateTransactionPdfService,
        PdfGeneratorService,
        // Infrastructure
        TransactionAccessService,
        CashFlowService,
        SalespersonAnalyticsService,
        DocumentNumberService,
        TransactionRepository,
        DebtCommitmentRepository,
        LedgerRepository,
    ],
    exports: [
        DocumentNumberService,
        TransactionService,
        TransactionReadService,
        TransactionWriteService,
        CreateSaleOrderService,
        CreateSaleService,
        ConvertSaleOrderToSaleService,
        CreatePaymentService,
        VoidTransactionService,
        CreateCreditNoteService,
        GetCustomerStatementService,
        ListAllTransactionsService,
        FindTransactionsByTypeService,
        GetTransactionByIdService,
        GetPendingDebtsService,
        GetPendingPaymentsSummaryService,
        GetPendingCommitmentsByCustomerService,
        GetSalesSummaryService,
        GetSalespersonCashService,
        AttachMediaToSaleOrderService,
        GetSaleOrderMediaService,
        DeleteSaleOrderMediaService,
        LedgerRepository,
    ],
})
export class TransactionModule {}
