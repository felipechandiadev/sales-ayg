import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { CommissionStatementLine, StatementLineKind, StatementStatus } from '../domain/commission-statement.entity';
import { CommissionType } from '../../seller/domain/seller.entity';
import { StatementView, formatSantiago, periodName } from './commission-statement.service';

const STATUS_LABEL: Record<StatementStatus, string> = {
  [StatementStatus.DRAFT]: 'Borrador',
  [StatementStatus.APPROVED]: 'Aprobada',
  [StatementStatus.PAID]: 'Pagada',
};

const KIND_LABEL: Record<StatementLineKind, string> = {
  [StatementLineKind.SALE]: 'Venta',
  [StatementLineKind.PAYMENT]: 'Cobro',
  [StatementLineKind.CREDIT_NOTE]: 'Nota de crédito',
  [StatementLineKind.ADJUSTMENT]: 'Ajuste',
};

type Statement = StatementView & { lines: CommissionStatementLine[] };

const money = (n: number) => `$${Math.round(n).toLocaleString('es-CL')}`;

/** Resumen en pares etiqueta/valor, común al Excel y al PDF. */
export function summaryRows(s: Statement): Array<[string, string]> {
  const rows: Array<[string, string]> = [
    ['Vendedor', s.sellerName],
    ['Período', periodName(s.period)],
    ['Estado', STATUS_LABEL[s.status]],
    ['Tipo de comisión', s.commissionType === CommissionType.COLLECTION ? 'Por cobranza' : 'Por ventas'],
    s.planName ? ['Plan', `${s.planName}${s.attainmentPercent != null ? ` · cumplimiento ${s.attainmentPercent}%` : ''}`] : ['Porcentaje', `${s.percentage}%`],
    ['Ventas netas', money(s.netSales)],
    ['Notas de crédito (neto)', money(s.creditNotesNet)],
    ['Cobrado neto', money(s.netCollected)],
    ['Base de comisión', money(s.base)],
    ['Comisión del mes', money(s.commissionAmount)],
    ['Ajustes', money(s.adjustmentsAmount)],
    ['Total a pagar', money(s.totalAmount)],
  ];
  if (s.paidAt) rows.push(['Pagada', `${formatSantiago(s.paidAt)}${s.paymentReference ? ` · ref. ${s.paymentReference}` : ''}`]);
  return rows;
}

/** Exporta una liquidación de comisión a Excel o PDF. */
@Injectable()
export class CommissionStatementExportService {
  async toExcel(s: Statement): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Liquidación');
    sheet.columns = [
      { width: 18 },
      { width: 18 },
      { width: 18 },
      { width: 18 },
      { width: 18 },
    ];

    sheet.addRow([`Liquidación de comisión ${s.documentNumber}`]).font = { bold: true, size: 14 };
    sheet.addRow([]);
    for (const [label, value] of summaryRows(s)) {
      const row = sheet.addRow([label, value]);
      row.getCell(1).font = { bold: true };
    }
    sheet.addRow([]);

    const header = sheet.addRow(['Fecha', 'Tipo', 'Documento', 'Aporte neto', 'Comisión']);
    header.font = { bold: true };
    for (const line of s.lines) {
      sheet.addRow([
        line.documentDate ? formatSantiago(line.documentDate) : '',
        KIND_LABEL[line.kind],
        line.documentNumber ?? line.note ?? '',
        line.net,
        line.commissionAmount ?? '',
      ]);
    }
    sheet.getColumn(4).numFmt = '#,##0';
    sheet.getColumn(5).numFmt = '#,##0.00';

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  toPdf(s: Statement): PDFKit.PDFDocument {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });

    doc.fontSize(20).font('Helvetica-Bold').text('LIQUIDACIÓN DE COMISIÓN', { align: 'center' });
    doc.fontSize(11).font('Helvetica').text(`${s.documentNumber} · ${periodName(s.period)}`, { align: 'center' });
    doc.moveDown(1);

    for (const [label, value] of summaryRows(s)) {
      doc.fontSize(10).font('Helvetica-Bold').text(`${label}: `, { continued: true }).font('Helvetica').text(value);
    }
    doc.moveDown(1);

    doc.fontSize(11).font('Helvetica-Bold').text('Detalle');
    doc.moveDown(0.3);
    const columns = [40, 130, 215, 385, 470];
    const printRow = (cells: string[], bold = false) => {
      const y = doc.y;
      doc.fontSize(9).font(bold ? 'Helvetica-Bold' : 'Helvetica');
      cells.forEach((cell, i) => doc.text(cell, columns[i], y, { width: (columns[i + 1] ?? 555) - columns[i] - 5, lineBreak: false }));
      doc.y = y + 14;
    };
    printRow(['Fecha', 'Tipo', 'Documento', 'Aporte neto', 'Comisión'], true);
    for (const line of s.lines) {
      if (doc.y > 770) doc.addPage();
      printRow([
        line.documentDate ? formatSantiago(line.documentDate).slice(0, 10) : '',
        KIND_LABEL[line.kind],
        line.documentNumber ?? 'Ajuste',
        money(line.net),
        line.commissionAmount != null ? money(line.commissionAmount) : '—',
      ]);
    }
    if (s.lines.length === 0) doc.fontSize(9).font('Helvetica').text('Sin documentos en el período.');
    doc.end();
    return doc;
  }
}
