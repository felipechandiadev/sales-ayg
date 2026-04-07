import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';

interface PDFTransactionData {
  documentNumber: string;
  createdAt: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  items: Array<{
    productName: string;
    cantidad: number;
    precioUnitario: number;
  }>;
  netAmount: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string;
}

@Injectable()
export class PdfGeneratorService {
  generateNotaVentaPDF(data: PDFTransactionData): PDFKit.PDFDocument {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
    });

    // Header
    doc
      .fontSize(24)
      .font('Helvetica-Bold')
      .text('NOTA DE VENTA', { align: 'center' });
    doc.moveDown(0.5);
    doc
      .fontSize(12)
      .font('Helvetica')
      .text(`Documento #${data.documentNumber}`, { align: 'center' });
    doc
      .fontSize(10)
      .font('Helvetica')
      .text(`Fecha: ${new Date(data.createdAt).toLocaleDateString('es-CL')}`, {
        align: 'center',
      });

    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(1);

    // Customer Section
    doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .text('CLIENTE', { underline: true });
    doc
      .fontSize(11)
      .font('Helvetica-Bold')
      .text(data.customerName);
    if (data.customerEmail) {
      doc
        .fontSize(10)
        .font('Helvetica')
        .text(`Email: ${data.customerEmail}`);
    }
    if (data.customerPhone) {
      doc
        .fontSize(10)
        .font('Helvetica')
        .text(`Teléfono: ${data.customerPhone}`);
    }

    doc.moveDown(0.5);

    // Items Table
    doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .text('PRODUCTOS', { underline: true });
    doc.moveDown(0.3);

    const tableTop = doc.y;
    const col1X = 50;
    const col2X = 400;
    const col3X = 480;
    const col4X = 540;
    const rowHeight = 25;

    // Table Header
    doc
      .fontSize(9)
      .font('Helvetica-Bold')
      .text('Producto', col1X, tableTop);
    doc.text('Cantidad', col2X, tableTop);
    doc.text('Precio Unit.', col3X, tableTop);
    doc.text('Total', col4X, tableTop, { align: 'right' });

    doc.moveTo(50, tableTop + 15).lineTo(540, tableTop + 15).stroke();

    // Table Rows
    let currentY = tableTop + rowHeight;
    data.items.forEach((item) => {
      const itemTotal = item.cantidad * item.precioUnitario;

      doc
        .fontSize(9)
        .font('Helvetica')
        .text(item.productName, col1X, currentY);
      doc.text(item.cantidad.toString(), col2X, currentY);
      doc.text(`$${item.precioUnitario.toLocaleString('es-CL')}`, col3X, currentY);
      doc.text(`$${itemTotal.toLocaleString('es-CL')}`, col4X, currentY, {
        align: 'right',
      });

      currentY += rowHeight;
    });

    doc.moveTo(50, currentY).lineTo(540, currentY).stroke();
    doc.moveDown(1);

    // Totals Section
    const totalsX = 380;
    doc
      .fontSize(10)
      .font('Helvetica')
      .text('Subtotal:', totalsX, currentY + 20);
    doc.text(
      `$${data.netAmount.toLocaleString('es-CL')}`,
      480,
      currentY + 20,
      { align: 'right' }
    );

    doc.text('IVA (19%):', totalsX, currentY + 40);
    doc.text(`$${data.taxAmount.toLocaleString('es-CL')}`, 480, currentY + 40, {
      align: 'right',
    });

    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('TOTAL:', totalsX, currentY + 60);
    doc.text(`$${data.totalAmount.toLocaleString('es-CL')}`, 480, currentY + 60, {
      align: 'right',
    });

    // Notes Section
    if (data.notes) {
      doc.moveDown(2);
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Notas:', { underline: true });
      doc
        .fontSize(9)
        .font('Helvetica')
        .text(data.notes, { width: 450 });
    }

    // Footer
    doc.moveDown(2);
    doc.moveTo(50, doc.y).lineTo(540, doc.y).stroke();
    doc
      .fontSize(8)
      .font('Helvetica')
      .text('Este documento fue generado automáticamente', { align: 'center' });

    doc.end();

    return doc;
  }
}
