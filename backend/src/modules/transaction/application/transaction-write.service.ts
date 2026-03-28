import { Injectable } from '@nestjs/common';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VoidTransactionDto } from './dto/void-transaction.dto';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import { Transaction } from '../domain/transaction.entity';
import { CreateSaleOrderService } from './create-sale-order.service';
import { CreateSaleService } from './create-sale.service';
import { CreatePaymentService } from './create-payment.service';
import { VoidTransactionService } from './void-transaction.service';
import { CreateCreditNoteService } from './create-credit-note.service';
import { ConvertQuotationToSaleService } from './convert-quotation-to-sale.service';

/**
 * TransactionWriteService - Delegator for all write operations on transactions
 *
 * This service acts as a facade that delegates to individual use-case services.
 * Following the Single Responsibility Principle, each method delegates to a
 * specialized service implementing that specific use case.
 *
 * Use case services:
 * - CreateSaleOrderService: Create quotation transactions
 * - CreateSaleService: Create confirmed sales with payment terms
 * - CreatePaymentService: Record customer payments
 * - VoidTransactionService: Reverse transactions with accounting entries
 * - CreateCreditNoteService: Issue credit notes against sales
 * - ConvertQuotationToSaleService: Transform quotations to confirmed sales
 */
@Injectable()
export class TransactionWriteService {
  constructor(
    private readonly createSaleOrderService: CreateSaleOrderService,
    private readonly createSaleService: CreateSaleService,
    private readonly createPaymentService: CreatePaymentService,
    private readonly voidTransactionService: VoidTransactionService,
    private readonly createCreditNoteService: CreateCreditNoteService,
    private readonly convertQuotationToSaleService: ConvertQuotationToSaleService,
  ) {}

  async createSaleOrder(dto: CreateSaleOrderDto): Promise<Transaction> {
    return this.createSaleOrderService.execute(dto);
  }

  async createSale(dto: CreateSaleDto): Promise<Transaction> {
    return this.createSaleService.execute(dto);
  }

  async createPayment(dto: CreatePaymentDto): Promise<Transaction> {
    return this.createPaymentService.execute(dto);
  }

  async voidTransaction(dto: VoidTransactionDto): Promise<Transaction> {
    return this.voidTransactionService.execute(dto);
  }

  async createCreditNote(dto: CreateCreditNoteDto): Promise<Transaction> {
    return this.createCreditNoteService.execute(dto);
  }

  async convertQuotationToSale(quotationId: string, invoiceFolio: string, documentUrl: string, userId: string) {
    return this.convertQuotationToSaleService.execute(quotationId, invoiceFolio, documentUrl, userId);
  }
}
