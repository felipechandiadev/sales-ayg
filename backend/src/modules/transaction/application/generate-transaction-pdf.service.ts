
import { Injectable } from '@nestjs/common';
import { GetTransactionByIdService } from './get-transaction-by-id.service';
import { PdfGeneratorService } from '@shared/services/pdf-generator.service';
import { TransactionType, DebtStatus } from '@shared/enums/transaction.enums';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Transaction } from '../domain/transaction.entity';

@Injectable()
export class GenerateTransactionPdfService {
  constructor(
    private getTransactionByIdService: GetTransactionByIdService,
    private pdfGeneratorService: PdfGeneratorService,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
  ) {}

  async execute(transactionId: string): Promise<PDFKit.PDFDocument> {
    // Get transaction details
    const transaction = await this.getTransactionByIdService.execute(
      transactionId,
    );

    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    // Generate PDF for SALE_ORDER (Nota de Venta) transactions
    if (transaction.type !== TransactionType.SALE_ORDER) {
      throw new Error(
        `PDF generation is only supported for SALE_ORDER transactions, got ${transaction.type}`,
      );
    }

    // Extract customer information
    const customerPerson = transaction.customer?.person ?? {};
    const customerName =
      customerPerson.businessName ||
      `${customerPerson.firstName || ''} ${customerPerson.lastName || ''}`.trim();

    // Extract items from transaction metadata
    const items = (transaction.metadata?.items ?? []).map((item: any) => ({
      productName: item.productName || item.name || 'N/A',
      cantidad: item.quantity || item.cantidad || 1,
      precioUnitario:
        item.unitPrice || item.precioUnitario || item.price || item.amount || 0,
    }));

    // Calculate amounts
    const netAmount = transaction.metadata?.netAmount || 0;
    const taxAmount = transaction.metadata?.taxAmount || 0;
    const totalAmount = transaction.amount || 0;

    // Convert createdAt to ISO string if it's a Date object
    const createdAtString =
      transaction.createdAt instanceof Date
        ? transaction.createdAt.toISOString()
        : transaction.createdAt;

    // Generate PDF
    const pdfStream = this.pdfGeneratorService.generateNotaVentaPDF({
      documentNumber: transaction.documentNumber || 'N/A',
      createdAt: createdAtString,
      customerName,
      customerEmail: customerPerson.email,
      customerPhone: customerPerson.phone,
      items,
      netAmount,
      taxAmount,
      totalAmount,
      notes: transaction.metadata?.notes,
    });

    return pdfStream;
  }

  /** Recibo de un cobro de cliente (CUSTOMER_PAYMENT). */
  async executeReceipt(paymentId: string): Promise<PDFKit.PDFDocument> {
    const payment = await this.getTransactionByIdService.execute(paymentId);
    if (payment.type !== TransactionType.CUSTOMER_PAYMENT) {
      throw new Error(`Receipt generation is only supported for CUSTOMER_PAYMENT transactions, got ${payment.type}`);
    }

    const person = payment.customer?.person ?? {};
    const customerName = person.businessName || `${person.firstName || ''} ${person.lastName || ''}`.trim();
    const sellerPerson = payment.user?.person;
    const sellerName =
      sellerPerson?.businessName || `${sellerPerson?.firstName || ''} ${sellerPerson?.lastName || ''}`.trim() || payment.user?.userName;

    // Venta a la que se aplicó el cobro y lo que queda por cobrar de ella.
    let saleDocument: string | undefined;
    let remainingBalance: number | undefined;
    if (payment.relatedTransactionId) {
      const sale = await this.transactionRepo.findOne({ where: { id: payment.relatedTransactionId } });
      saleDocument = sale?.invoiceFolio ? `Factura ${sale.invoiceFolio} (${sale.documentNumber})` : sale?.documentNumber;
      const open = await this.debtRepo.find({ where: { transactionId: payment.relatedTransactionId, status: DebtStatus.PENDING } });
      remainingBalance = open.reduce((sum, c) => sum + Number(c.amount), 0);
    }

    return this.pdfGeneratorService.generatePaymentReceiptPDF({
      documentNumber: payment.documentNumber || 'N/A',
      createdAt: payment.createdAt instanceof Date ? payment.createdAt.toISOString() : String(payment.createdAt),
      customerName,
      amount: Number(payment.amount),
      paymentMethod: payment.paymentMethod || payment.metadata?.bank || 'N/A',
      saleDocument,
      sellerName: sellerName || undefined,
      reference: payment.metadata?.reference,
      notes: payment.metadata?.notes,
      remainingBalance,
    });
  }
}
