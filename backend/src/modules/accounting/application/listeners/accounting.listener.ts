import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Ledger } from '../../../transaction/domain/ledger.entity';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { PaymentMethod } from '@shared/enums/transaction.enums';

/**
 * Listener de eventos contables
 * Escucha eventos de transacciones y crea asientos contables automáticamente
 */
@Injectable()
export class AccountingListener {
  private readonly logger = new Logger('AccountingListener');

  constructor(
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Escucha evento: sale.confirmed
   * Crea asientos contables cuando se convierte una nota de venta a venta
   * Asientos:
   * - Débito: Cuentas por cobrar (monto total)
   * - Crédito: Ventas (neto)
   * - Crédito: IVA por pagar (19%)
   */
  @OnEvent('sale.confirmed')
  async handleSaleConfirmed(payload: {
    saleId: string;
    documentNumber: string;
    amount: number;
    invoiceNumber: string;
    originalDocumentNumber: string;
    customerId: string;
  }) {
    try {
      this.logger.log('[handleSaleConfirmed] Creando asientos contables', {
        saleId: payload.saleId,
        invoiceNumber: payload.invoiceNumber,
        amount: payload.amount,
      });

      // Calcular neto e IVA
      const netAmount = payload.amount / (1 + VAT_RATE);
      const vatAmount = payload.amount - netAmount;

      // 1. Débito: Cuentas por cobrar
      const debitEntry = this.ledgerRepo.create({
        accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
        debit: payload.amount,
        credit: 0,
        transactionId: payload.saleId,
        customerId: payload.customerId,
        description: `Venta ${payload.invoiceNumber} (Nota ${payload.originalDocumentNumber})`,
      });

      // 2. Crédito: Ingresos por ventas
      const creditSalesEntry = this.ledgerRepo.create({
        accountCode: AccountCodes.SALES,
        debit: 0,
        credit: netAmount,
        transactionId: payload.saleId,
        customerId: payload.customerId,
        description: `Ingresos venta ${payload.invoiceNumber}`,
      });

      // 3. Crédito: IVA por pagar (19%)
      const creditVatEntry = this.ledgerRepo.create({
        accountCode: AccountCodes.VAT_PAYABLE,
        debit: 0,
        credit: vatAmount,
        transactionId: payload.saleId,
        customerId: payload.customerId,
        description: `IVA venta ${payload.invoiceNumber} (19%)`,
      });

      // Guardar asientos
      await this.ledgerRepo.save([debitEntry, creditSalesEntry, creditVatEntry]);

      this.logger.log('[handleSaleConfirmed] Asientos creados exitosamente', {
        saleId: payload.saleId,
        debit: payload.amount,
        creditSales: netAmount,
        creditVat: vatAmount,
      });

      // Auditoría
      this.eventEmitter.emitAsync('accounting.entry_created', {
        referenceId: payload.saleId,
        referenceType: 'SALE',
        timestamp: new Date().toISOString(),
        entriesCount: 3,
      });
    } catch (error) {
      this.logger.error('[handleSaleConfirmed] Error creando asientos', {
        error: error instanceof Error ? error.message : String(error),
        saleId: payload.saleId,
        stack: error instanceof Error ? error.stack : undefined,
      });
    }
  }

  /**
   * Escucha evento: debt_commitment.payment_received
   * Crea asientos contables cuando se recibe un pago
   * Asientos:
   * - Débito: Efectivo/Banco según método de pago
   * - Crédito: Cuentas por cobrar
   */
  @OnEvent('debt_commitment.payment_received')
  async handlePaymentReceived(payload: {
    debtCommitmentId: string;
    paymentTransactionId: string;
    saleId: string;
    customerId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    invoiceNumber: string;
  }) {
    try {
      this.logger.log('[handlePaymentReceived] Creando asientos de pago', {
        paymentTransactionId: payload.paymentTransactionId,
        amount: payload.amount,
        paymentMethod: payload.paymentMethod,
      });

      // Determinar cuenta según método de pago
      let debitAccountCode = AccountCodes.SALESPERSON_CASH; // Default: Efectivo
      if (payload.paymentMethod === PaymentMethod.TRANSFER) {
        debitAccountCode = AccountCodes.BANK;
      } else if (payload.paymentMethod === PaymentMethod.CHECK) {
        debitAccountCode = AccountCodes.CHECKS_RECEIVABLE;
      }

      // 1. Débito: Efectivo/Banco/Cheques según método
      const debitEntry = this.ledgerRepo.create({
        accountCode: debitAccountCode,
        debit: payload.amount,
        credit: 0,
        transactionId: payload.paymentTransactionId,
        customerId: payload.customerId,
        description: `Pago recibido ${payload.invoiceNumber} (${payload.paymentMethod})`,
      });

      // 2. Crédito: Reducción de cuentas por cobrar
      const creditEntry = this.ledgerRepo.create({
        accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
        debit: 0,
        credit: payload.amount,
        transactionId: payload.paymentTransactionId,
        customerId: payload.customerId,
        description: `Pago aplicado ${payload.invoiceNumber}`,
      });

      // Guardar asientos
      await this.ledgerRepo.save([debitEntry, creditEntry]);

      this.logger.log('[handlePaymentReceived] Asientos de pago creados exitosamente', {
        paymentTransactionId: payload.paymentTransactionId,
        accountCode: debitAccountCode,
        amount: payload.amount,
      });

      // Auditoría
      this.eventEmitter.emitAsync('accounting.entry_created', {
        referenceId: payload.paymentTransactionId,
        referenceType: 'PAYMENT',
        timestamp: new Date().toISOString(),
        entriesCount: 2,
      });
    } catch (error) {
      this.logger.error('[handlePaymentReceived] Error creando asientos de pago', {
        error: error instanceof Error ? error.message : String(error),
        paymentTransactionId: payload.paymentTransactionId,
        stack: error instanceof Error ? error.stack : undefined,
      });
    }
  }
}

