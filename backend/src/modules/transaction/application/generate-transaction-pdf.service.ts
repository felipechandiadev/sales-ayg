'use server';

import { Injectable } from '@nestjs/common';
import { GetTransactionByIdService } from './get-transaction-by-id.service';
import { PdfGeneratorService } from '@shared/services/pdf-generator.service';
import { TransactionType } from '@shared/enums/transaction.enums';

@Injectable()
export class GenerateTransactionPdfService {
  constructor(
    private getTransactionByIdService: GetTransactionByIdService,
    private pdfGeneratorService: PdfGeneratorService,
  ) {}

  async execute(transactionId: string): Promise<PDFKit.PDFDocument> {
    // Get transaction details
    const transaction = await this.getTransactionByIdService.execute(
      transactionId,
    );

    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    // Generate PDF for SALE_ORDER (Nota de Venta) or QUOTATION transactions
    if (transaction.type !== TransactionType.SALE_ORDER && transaction.type !== TransactionType.QUOTATION) {
      throw new Error(
        `PDF generation is only supported for SALE_ORDER/QUOTATION transactions, got ${transaction.type}`,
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
}
