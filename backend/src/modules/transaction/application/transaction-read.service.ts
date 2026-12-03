import { Injectable } from "@nestjs/common";
import { GetCustomerStatementService } from "./get-customer-statement.service";
import { ListAllTransactionsService } from "./list-all-transactions.service";
import { FindTransactionsByTypeService } from "./find-transactions-by-type.service";
import { GetTransactionByIdService } from "./get-transaction-by-id.service";
import { GetPendingDebtsService } from "./get-pending-debts.service";
import { GetPendingPaymentsSummaryService } from "./get-pending-payments-summary.service";
import { GetSalesSummaryService } from "./get-sales-summary.service";
import { GetSalespersonCashService } from "./get-salesperson-cash.service";
import { TransactionType } from "@shared/enums/transaction.enums";

/**
 * TransactionReadService - Delegator for all read operations on transactions
 *
 * This service acts as a facade that delegates to individual read use-case services.
 * Following the Single Responsibility Principle, each method delegates to a
 * specialized service implementing that specific use case.
 *
 * Use case services:
 * - GetCustomerStatementService: Get ledger movements and balance for a customer
 * - ListAllTransactionsService: Retrieve all transactions with relations
 * - FindTransactionsByTypeService: Filter transactions by type
 * - GetTransactionByIdService: Get single transaction with full details
 * - GetPendingDebtsService: Retrieve unpaid debt commitments
 * - GetPendingPaymentsSummaryService: Group pending debts by customer
 * - GetSalesSummaryService: Aggregate sales totals by date
 * - GetSalespersonCashService: Get cash transactions by salesperson
 */
@Injectable()
export class TransactionReadService {
  constructor(
    private readonly getCustomerStatementService: GetCustomerStatementService,
    private readonly listAllTransactionsService: ListAllTransactionsService,
    private readonly findTransactionsByTypeService: FindTransactionsByTypeService,
    private readonly getTransactionByIdService: GetTransactionByIdService,
    private readonly getPendingDebtsService: GetPendingDebtsService,
    private readonly getPendingPaymentsSummaryService: GetPendingPaymentsSummaryService,
    private readonly getSalesSummaryService: GetSalesSummaryService,
    private readonly getSalespersonCashService: GetSalespersonCashService,
  ) {}

  async getCustomerStatement(customerId: string, page?: number, limit?: number) {
    return this.getCustomerStatementService.execute(customerId, page, limit);
  }

  async findAll(limit?: number, offset?: number) {
    return this.listAllTransactionsService.execute(limit, offset);
  }

  async findByType(type: TransactionType, userId?: string) {
    return this.findTransactionsByTypeService.execute(type, userId);
  }

  async findOne(id: string) {
    return this.getTransactionByIdService.execute(id);
  }

  async getPendingDebts(customerId?: string) {
    if (!customerId) {
      throw new Error("Customer ID is required to get pending debts");
    }
    return this.getPendingDebtsService.execute(customerId);
  }

  async getPendingPaymentsSummary(userId?: string) {
    return this.getPendingPaymentsSummaryService.execute(userId);
  }

  async getSalesSummary(byDate: Date, userId?: string) {
    return this.getSalesSummaryService.execute(byDate, userId);
  }

  async getSalespersonCash(userId?: string) {
    return this.getSalespersonCashService.execute(userId);
  }
}
