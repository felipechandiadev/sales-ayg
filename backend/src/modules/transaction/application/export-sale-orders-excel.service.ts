import { Injectable } from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { TransactionType } from '@shared/enums/transaction.enums';
import { VAT_RATE } from '@shared/constants/account-codes';
import * as ExcelJS from 'exceljs';

/**
 * Service to export sale orders to Excel format
 * Applies same filtering/sorting logic as getSaleOrders but without pagination
 */
@Injectable()
export class ExportSaleOrdersExcelService {
  constructor(private readonly transactionService: TransactionService) {}

  /**
   * Export sale orders to Excel buffer
   * @param search Optional search term applied to documentNumber, customerName, sellerName
   * @param filtersParam Optional filters in format "columnA-valueA,columnB-valueB"
   * @param sortField Optional field to sort by
   * @param sort Sort direction (asc|desc)
   * @returns Buffer containing the Excel file
   */
  async export(
    search?: string,
    filtersParam?: string,
    sortField?: string,
    sort?: string,
  ): Promise<Buffer> {
    // Load all sale-order transactions
    const allData = await this.transactionService.findByType(TransactionType.SALE_ORDER);

    // Build lightweight records to perform search/filter/sort in-memory
    const lightweight = allData.map((t) => {
      const items = t.metadata?.items ?? [];
      const itemsCount = items.length;
      const netAmount = t.metadata?.netAmount ?? (itemsCount > 0 ? items.reduce((s, it) => s + (it.total ?? 0), 0) : Math.round(t.amount / (1 + VAT_RATE)));
      const taxAmount = t.metadata?.taxAmount ?? (t.amount - netAmount);
      const customerPerson = t.customer?.person;
      const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
      const sellerPerson = t.user?.person;
      const sellerName = (sellerPerson?.businessName ?? `${sellerPerson?.firstName ?? ''} ${sellerPerson?.lastName ?? ''}`.trim()) || t.user?.userName || null;

      return {
        id: t.id,
        documentNumber: t.documentNumber,
        amount: t.amount,
        netAmount,
        taxAmount,
        itemsCount,
        customerName: customerName || t.customer?.person?.firstName || null,
        sellerName,
        status: t.status,
        createdAt: t.createdAt,
        customer: t.customer,
        user: t.user,
        metadata: t.metadata,
      };
    });

    // Apply search (global search across documentNumber, customerName, sellerName)
    let filtered = lightweight;
    if (search && search.trim().length > 0) {
      const searchLower = search.toLowerCase().trim();
      filtered = lightweight.filter((item) => {
        const docMatch = item.documentNumber?.toLowerCase().includes(searchLower) ?? false;
        const custMatch = item.customerName?.toLowerCase().includes(searchLower) ?? false;
        const sellerMatch = item.sellerName?.toLowerCase().includes(searchLower) ?? false;
        return docMatch || custMatch || sellerMatch;
      });
    }

    // Apply column filters (e.g., "customerName-ju,status-Pro,documentNumber-90")
    if (filtersParam && filtersParam.trim().length > 0) {
      const filterPairs = filtersParam.split(',').filter((f) => f.trim().length > 0);
      for (const pair of filterPairs) {
        const [field, encodedValue] = pair.split('-');
        if (!field || !encodedValue) continue;
        const value = decodeURIComponent(encodedValue).toLowerCase();
        filtered = filtered.filter((item) => {
          const fieldValue = (item as unknown as Record<string, unknown>)[field];
          if (typeof fieldValue === 'string') {
            return fieldValue.toLowerCase().includes(value);
          }
          return false;
        });
      }
    }

    // Apply sorting
    const sortOrder = sort === 'desc' ? 'desc' : 'asc';
    if (sortField && sortField.trim().length > 0) {
      filtered.sort((a, b) => {
        const aVal = (a as unknown as Record<string, string | number | Date>)[sortField];
        const bVal = (b as unknown as Record<string, string | number | Date>)[sortField];

        let comparison = 0;
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          comparison = aVal - bVal;
        } else if (typeof aVal === 'string' && typeof bVal === 'string') {
          comparison = aVal.localeCompare(bVal);
        } else if (aVal instanceof Date && bVal instanceof Date) {
          comparison = aVal.getTime() - bVal.getTime();
        } else {
          return 0;
        }

        return sortOrder === 'desc' ? -comparison : comparison;
      });
    } else {
      // Default sort by createdAt descending
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Notas de Venta', {
      pageSetup: { paperSize: 9, orientation: 'landscape' },
    });

    // Define columns
    const columns: any[] = [
      { header: 'Folio', key: 'documentNumber', width: 15 },
      { header: 'Fecha', key: 'createdAt', width: 20 },
      { header: 'Cliente', key: 'customerName', width: 30 },
      { header: 'Vendedor', key: 'sellerName', width: 25 },
      { header: 'Estado', key: 'status', width: 15 },
      { header: 'Neto', key: 'netAmount', width: 15 },
      { header: 'IVA', key: 'taxAmount', width: 15 },
      { header: 'Total', key: 'amount', width: 15 },
      { header: 'Ítems', key: 'itemsCount', width: 10 },
    ];

    worksheet.columns = columns;

    // Style header row
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF366092' },
    };
    worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' };

    // Add data rows
    filtered.forEach((record) => {
      const createdAtDate = new Date(record.createdAt);
      const formattedDate = createdAtDate.toLocaleDateString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      worksheet.addRow({
        documentNumber: record.documentNumber,
        createdAt: formattedDate,
        customerName: record.customerName || 'N/A',
        sellerName: record.sellerName || '-',
        status: this.translateStatus(record.status),
        netAmount: `$${Number(record.netAmount).toLocaleString('es-CL')}`,
        taxAmount: `$${Number(record.taxAmount).toLocaleString('es-CL')}`,
        amount: `$${Number(record.amount).toLocaleString('es-CL')}`,
        itemsCount: record.itemsCount,
      });
    });

    // Format data rows
    worksheet.eachRow((row) => {
      if (row.number > 1) {
        row.alignment = { horizontal: 'left', vertical: 'middle' };
        row.border = {
          top: { style: 'thin', color: { argb: 'FFCCCCCC' } },
          left: { style: 'thin', color: { argb: 'FFCCCCCC' } },
          bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } },
          right: { style: 'thin', color: { argb: 'FFCCCCCC' } },
        };
        // Format currency columns
        ['netAmount', 'taxAmount', 'amount'].forEach((key) => {
          const col = columns.findIndex((c) => c.key === key) + 1;
          row.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' };
        });
      }
    });

    // Add totals row
    if (filtered.length > 0) {
      const totalNetAmount = filtered.reduce((sum, r) => sum + Number(r.netAmount), 0);
      const totalTaxAmount = filtered.reduce((sum, r) => sum + Number(r.taxAmount), 0);
      const totalAmount = filtered.reduce((sum, r) => sum + Number(r.amount), 0);

      const totalsRow = worksheet.addRow({
        documentNumber: '',
        createdAt: '',
        customerName: 'TOTALES',
        sellerName: '',
        status: '',
        netAmount: `$${totalNetAmount.toLocaleString('es-CL')}`,
        taxAmount: `$${totalTaxAmount.toLocaleString('es-CL')}`,
        amount: `$${totalAmount.toLocaleString('es-CL')}`,
        itemsCount: '',
      });

      totalsRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      totalsRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF366092' },
      };
      totalsRow.alignment = { horizontal: 'left', vertical: 'middle' };
      ['netAmount', 'taxAmount', 'amount'].forEach((key) => {
        const col = columns.findIndex((c) => c.key === key) + 1;
        totalsRow.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' };
      });
    }

    // Generate Excel file buffer
    const buffer = (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
    return buffer;
  }

  /**
   * Translate transaction status to Spanish label
   */
  private translateStatus(status: string): string {
    const statusMap: Record<string, string> = {
      OPEN: 'Pendiente',
      CONFIRMED: 'Procesada',
      PENDING: 'Pendiente',
      PAID: 'Pagada',
      VOIDED: 'Anulada',
      ARCHIVED: 'Archivada',
    };
    return statusMap[status] || status;
  }
}
