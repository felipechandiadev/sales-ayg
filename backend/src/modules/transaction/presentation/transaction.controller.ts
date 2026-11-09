import { Logger,
    Controller,
    Get,
    Post,
    Delete,
    Body,
    Param,
    UseGuards,
    ParseUUIDPipe,
    Query,
    Req,
    BadRequestException,
    NotFoundException,
    InternalServerErrorException,
    Response,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TransactionService } from '../application/transaction.service';
import { GetSaleOrderMediaService } from '../application/get-sale-order-media.service';
import { ConvertSaleOrderToSaleService } from '../application/convert-sale-order-to-sale.service';
import { GetPendingPaymentsSummaryService } from '../application/get-pending-payments-summary.service';
import { GetPendingCommitmentsByCustomerService } from '../application/get-pending-commitments-by-customer.service';
import { ExportSaleOrdersExcelService } from '../application/export-sale-orders-excel.service';
import { Transaction } from '../domain/transaction.entity';
import { VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType } from '@shared/enums/transaction.enums';
import { CreateSaleOrderDto } from '../application/dto/create-sale-order.dto';
import { CreateSaleOrderWithMediaDto } from '../application/dto/create-sale-order-with-media.dto';
import { AttachMediaToSaleOrderDto } from '../application/dto/attach-media-to-sale-order.dto';
import { ConvertSaleOrderToSaleDto } from '../application/dto/convert-sale-order-to-sale.dto';
import { CreateSaleDto } from '../application/dto/create-sale.dto';
import { CreatePaymentDto } from '../application/dto/create-payment.dto';
import { VoidTransactionDto } from '../application/dto/void-transaction.dto';
import { CreateCreditNoteDto } from '../application/dto/create-credit-note.dto';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { Customer } from '../../customer/domain/customer.entity';
import { DataSource } from 'typeorm';
import type { Response as ExpressResponse } from 'express';
import { GenerateTransactionPdfService } from '../application/generate-transaction-pdf.service';
import { DebtCommitment } from '../domain/debt-commitment.entity';

const logger = new Logger('TransactionController');

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionController {
    constructor(
    private readonly dataSource: DataSource,
        private readonly generateTransactionPdfService: GenerateTransactionPdfService,
        private readonly transactionService: TransactionService,
        private readonly getSaleOrderMediaService: GetSaleOrderMediaService,
        private readonly convertSaleOrderToSaleService: ConvertSaleOrderToSaleService,
        private readonly getPendingPaymentsSummaryService: GetPendingPaymentsSummaryService,
        private readonly getPendingCommitmentsByCustomerService: GetPendingCommitmentsByCustomerService,
        private readonly exportSaleOrdersExcelService: ExportSaleOrdersExcelService,
        private readonly eventEmitter: EventEmitter2,
        @InjectRepository(Transaction)
        private readonly transactionRepo: Repository<Transaction>,
    ) {}

    /**
     * POST /transactions/sale-order
     * Crea una nota de venta (borrador)
     * userId es extraído automáticamente del JWT
     * Opcionalmente: incluir mediaIds para adjuntar archivos
     */
    @Post('sale-order')
    async createSaleOrder(@Body() dto: CreateSaleOrderWithMediaDto, @Req() req: any) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        const userId = req.user?.userId;
        logger.log('[TransactionController] POST sale-order - User from JWT:', { userId, userName: req.user?.userName });
        
        if (!userId) {
            logger.error('[TransactionController] POST sale-order - No userId in JWT');
            throw new Error('No user ID found in authorization token');
        }
        
        dto.userId = userId;
        logger.log('[TransactionController] POST sale-order - Creating with:', { 
            customerId: dto.customerId,
            userId: dto.userId,
            amount: dto.amount,
            mediaIds: (dto as CreateSaleOrderWithMediaDto).mediaIds?.length || 0,
        });
        
        return {
            data: await this.transactionService.createSaleOrder(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /** SELLER may act only on sale orders they created; ADMIN unrestricted. */
    private async assertCanManageSaleOrder(saleOrderId: string, user: AuthContext): Promise<void> {
        if (user.role === UserRole.ADMIN) return;
        const order = await this.dataSource.getRepository(Transaction).findOne({
            where: { id: saleOrderId, type: TransactionType.SALE_ORDER },
        });
        if (!order || order.userId !== user.userId) {
            throw new NotFoundException('Nota de venta no encontrada');
        }
    }

    /**
     * POST /transactions/sale-orders/:id/convert-to-sale
     * Convierte una nota de venta (SALE_ORDER) a una venta confirmada (SALE)
     * Genera número de factura (VTA-XXXXXX)
     * Crea compromisos de deuda y asientos contables
     * userId es extraído automáticamente del JWT
     */
    @Post('sale-orders/:id/convert-to-sale')
    async convertSaleOrderToSale(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: ConvertSaleOrderToSaleDto,
        @Req() req: any,
    ) {
        const sellerId = req.user?.userId;
        await this.assertCanManageSaleOrder(id, req.user);
        logger.log('[TransactionController] POST sale-orders/:id/convert-to-sale', {
            saleOrderId: id,
            paymentTermsCount: dto.paymentTerms.length,
            invoiceMediaId: dto.invoiceMediaId,
            sellerId,
        });

        try {
            const converted = await this.convertSaleOrderToSaleService.execute(dto, sellerId);
            
            logger.log('[TransactionController] Conversion successful', {
                transactionId: converted.id,
                invoiceNumber: converted.metadata?.invoiceNumber,
            });

            // Event sale.confirmed is now emitted by ConvertSaleOrderToSaleService
            // No need to emit it here anymore

            return {
                success: true,
                transactionId: converted.id,
                documentNumber: converted.documentNumber,
                invoiceNumber: converted.metadata?.invoiceNumber,
                data: converted,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            logger.error('[TransactionController] Conversion failed:', error);
            throw error;
        }
    }

    /**
     * POST /transactions/sale
     * Crea una venta confirmada (afecta contabilidad)
     * userId es extraído automáticamente del JWT
     */
    @Post('sale')
    async createSale(@Body() dto: CreateSaleDto, @Req() req: any) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        dto.userId = req.user.userId;
        
        return {
            data: await this.transactionService.createSale(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/payment
     * Registra un pago de cliente
     * userId es extraído automáticamente del JWT
     */
    @Post('payment')
    async createPayment(@Body() dto: CreatePaymentDto, @Req() req: any) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        await this.assertDebtAccess(dto.debtCommitmentId, req.user as AuthContext);
        dto.userId = req.user.userId;
        
        return {
            data: await this.transactionService.createPayment(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/payments
     * Alias endpoint - same as /payment (plural for API consistency)
     * Registra un pago de cliente
     * userId es extraído automáticamente del JWT
     */
    @Post('payments')
    async createPaymentAlias(@Body() dto: CreatePaymentDto, @Req() req: any) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        await this.assertDebtAccess(dto.debtCommitmentId, req.user as AuthContext);
        dto.userId = req.user.userId;
        
        return {
            data: await this.transactionService.createPayment(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/void
     * Anula una transacción
     * userId es extraído automáticamente del JWT
     */
    @Roles(UserRole.ADMIN)
    @Post('void')
    async voidTransaction(@Body() dto: VoidTransactionDto, @Req() req: any) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        dto.userId = req.user.userId;
        
        return {
            data: await this.transactionService.voidTransaction(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/credit-note
     * Emite una nota de crédito (devolución)
     */
    @Roles(UserRole.ADMIN)
    @Post('credit-note')
    async createCreditNote(@Body() dto: CreateCreditNoteDto) {
        return {
            data: await this.transactionService.createCreditNote(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/sale-orders/:saleOrderId/media
     * Vincular archivo (ya subido) a nota de venta
     * Body: { mediaId, description? }
     */
    @Post('sale-orders/:saleOrderId/media')
    async attachMediaToSaleOrder(
        @Param('saleOrderId', ParseUUIDPipe) saleOrderId: string,
        @Body() body: AttachMediaToSaleOrderDto,
        @CurrentUser() user: AuthContext,
    ) {
        await this.assertCanManageSaleOrder(saleOrderId, user);
        const attachedMedia = await this.transactionService.attachMediaToSaleOrder({
            ...body,
            saleOrderId,
        });
        
        return {
            data: attachedMedia,
            message: 'Media attached successfully',
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * DELETE /transactions/sale-orders/:saleOrderId/media/:mediaId
     * Desasociar archivo de nota de venta
     */
    @Delete('sale-orders/:saleOrderId/media/:mediaId')
    async deleteSaleOrderMedia(
        @Param('saleOrderId', ParseUUIDPipe) saleOrderId: string,
        @Param('mediaId', ParseUUIDPipe) mediaId: string,
        @CurrentUser() user: AuthContext,
    ) {
        await this.assertCanManageSaleOrder(saleOrderId, user);
        await this.transactionService.deleteSaleOrderMedia(mediaId);
        
        return {
            message: 'Media removed from sale order',
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET ALL - Specific routes must come BEFORE generic :id route
     */

    /**
        * GET /transactions/sale-orders
        * Lista notas de venta (borradores) con paginación, ordenamiento, búsqueda global y filtrado por columnas.
        * Query params:
        *  - page (default: 1)
        *  - limit (default: 25)
        *  - sortField (campo a ordenar, ej: customerName)
        *  - sort (asc|desc)
        *  - search (búsqueda global, aplicada a documentNumber/customerName/sellerName)
        *  - filtration (flag booleano para indicar que se aplicaron filtros)
        *  - filters (cadena: "columnA-valueA,columnB-valueB" donde los valores vienen codificados con encodeURIComponent)
        *
        * Ejemplo:
        * /admin/transactions/sale-orders?limit=25&page=1&sort=desc&sortField=customerName&filtration=true&filters=customerName-ju%2Cstatus-Pro%2CdocumentNumber-90&search=i8io
     */
    @Get('sale-orders')
    async getSaleOrders(
        @CurrentUser() user: AuthContext,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '25',
        @Query('sortField') sortField?: string,
        @Query('sort') sort?: string,
        @Query('search') search?: string,
        @Query('filters') filtersParam?: string,
        @Query('filtration') filtration?: string,
    ) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
        const skip = (pageNum - 1) * pageSize;
        const sortOrder = (sort === 'desc' ? 'desc' : 'asc') as 'asc' | 'desc';

        // Load all sale-order transactions (small datasets expected; if large, move filtering to DB)
        let allData = (await this.transactionService.findByType(TransactionType.SALE_ORDER)).filter(
            (t) => user.role === UserRole.ADMIN || t.userId === user.userId,
        );

        // Build lightweight records (no media yet) to perform search/filter/sort/pagination in-memory
        const lightweight = allData.map((t) => {
            const items = t.metadata?.items ?? [];
            const itemsCount = items.length;
            const netAmount = t.metadata?.netAmount ?? (itemsCount > 0 ? items.reduce((s, it) => s + (it.total ?? 0), 0) : Math.round(t.amount / (1 + VAT_RATE)));
            const taxAmount = t.metadata?.taxAmount ?? (t.amount - netAmount);
            const customerPerson = (t as any).customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            const sellerPerson = (t as any).user?.person;
            const sellerName = (sellerPerson?.businessName ?? `${sellerPerson?.firstName ?? ''} ${sellerPerson?.lastName ?? ''}`.trim()) || (t as any).user?.userName || null;

            return {
                id: t.id,
                documentNumber: t.documentNumber,
                amount: t.amount,
                netAmount,
                taxAmount,
                itemsCount,
                customerName: customerName || (t as any).customer?.person?.firstName || null,
                sellerName,
                seller: {
                    id: (t as any).user?.id,
                    userName: (t as any).user?.userName,
                    person: (t as any).user?.person,
                },
                customer: t.customer,
                createdAt: t.createdAt,
                metadata: t.metadata,
                status: t.status,
                __original: t, // keep original reference for later media fetching
            };
        });

        // Parse filters param: "column-value,column2-value2" (values are URL-encoded)
        const filters: Record<string, string> = {};
        if (filtersParam) {
            const pairs = filtersParam.split(',').filter(Boolean);
            pairs.forEach((pair) => {
                const idx = pair.indexOf('-');
                if (idx > -1) {
                    const col = pair.substring(0, idx);
                    const val = decodeURIComponent(pair.substring(idx + 1));
                    filters[col] = val;
                }
            });
        }

        // Map of status labels (used for filtering by human-friendly label)
        const statusLabel: Record<string, string> = {
            OPEN: 'Pendiente',
            CONFIRMED: 'Procesada',
            PENDING: 'Pendiente',
            PAID: 'Pagada',
            VOIDED: 'Anulada',
            ARCHIVED: 'Archivada',
        };

        // Apply column filters and global search (both are case-insensitive)
        const searchLower = search ? String(search).trim().toLowerCase() : '';

        let filtered = lightweight.filter((rec) => {
            // Column filters
            for (const [col, val] of Object.entries(filters)) {
                const valLower = String(val).toLowerCase();
                if (col === 'status') {
                    const label = statusLabel[rec.status] || String(rec.status || '');
                    if (!String(rec.status || '').toLowerCase().includes(valLower) && !label.toLowerCase().includes(valLower)) {
                        return false;
                    }
                } else {
                    const fieldVal = (rec as any)[col];
                    if (fieldVal == null) return false;
                    if (!String(fieldVal).toLowerCase().includes(valLower)) return false;
                }
            }

            // Global search across selected fields
            if (searchLower) {
                const hay = [rec.documentNumber, rec.customerName, rec.sellerName, (rec as any).metadata?.notes]
                    .filter(Boolean)
                    .map((v) => String(v).toLowerCase());

                const matches = hay.some((h) => h.includes(searchLower));
                if (!matches) return false;
            }

            return true;
        });

        // Apply sorting on the filtered set
        if (sortField) {
            filtered = filtered.sort((a, b) => {
                const aVal = (a as any)[sortField];
                const bVal = (b as any)[sortField];

                if (aVal == null && bVal == null) return 0;
                if (aVal == null) return sortOrder === 'asc' ? 1 : -1;
                if (bVal == null) return sortOrder === 'asc' ? -1 : 1;

                if (typeof aVal === 'string') {
                    return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
                }

                if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
                if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
                return 0;
            });
        }

        const total = filtered.length;

        // Paginate
        const pageSlice = filtered.slice(skip, skip + pageSize);

        // For the paged results, fetch attached media and related invoice folio
        const mapped = await Promise.all(pageSlice.map(async (rec) => {
            let attachedMedia: any[] = [];
            try {
                attachedMedia = await this.getSaleOrderMediaService.execute(rec.id);
            } catch (err) {
                logger.warn(`[TransactionController] Failed to get media for sale order ${rec.id}:`, err);
            }

            const attached = attachedMedia.map((m) => ({
                id: m.id,
                fileName: m.fileName,
                mimeType: m.mimeType,
                fileSize: m.size,
                fileUrl: m.cloudflareUrl || (m.localPath ? `/uploads${m.localPath}` : ''),
                uploadedAt: m.createdAt,
            }));

            // Fetch related sale (invoice) folio if this note has been converted
            let invoiceFolio: string | null = null;
            try {
                const relatedSale = await this.transactionRepo.findOne({
                    where: { relatedTransactionId: rec.id, type: TransactionType.SALE },
                });
                if (relatedSale) {
                    invoiceFolio = relatedSale.invoiceFolio || null;
                }
            } catch (err) {
                logger.warn(`[TransactionController] Failed to get invoice folio for sale order ${rec.id}:`, err);
            }

            return {
                id: rec.id,
                documentNumber: rec.documentNumber,
                amount: rec.amount,
                netAmount: rec.netAmount,
                taxAmount: rec.taxAmount,
                itemsCount: rec.itemsCount,
                customerName: rec.customerName,
                sellerName: rec.sellerName,
                seller: rec.seller,
                customer: rec.customer,
                createdAt: rec.createdAt,
                metadata: rec.metadata,
                status: rec.status,
                attachedMedia: attached,
                mediaCount: attached.length,
                invoiceFolio,
            };
        }));

        logger.log('[TransactionController] GET sale-orders - Mapped response:', {
            count: mapped.length,
            total,
            page: pageNum,
            limit: pageSize,
            sample: mapped.slice(0, 2),
        });

        return {
            data: mapped,
            total,
            page: pageNum,
            limit: pageSize,
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/sale-orders/export/excel
     * Exporta notas de venta a Excel con los mismos filtros, búsqueda y ordenamiento
     * BUT sin paginación - devuelve TODOS los registros que coincidan los filtros
     * Query params: mismos que /sale-orders (search, filters, sortField, sort)
     */
    @Roles(UserRole.ADMIN)
    @Get('sale-orders/export/excel')
    async exportSaleOrdersToExcel(
        @Response() res: any,
        @Query('sortField') sortField?: string,
        @Query('sort') sort?: string,
        @Query('search') search?: string,
        @Query('filters') filtersParam?: string,
    ) {
        try {
            const buffer = await this.exportSaleOrdersExcelService.export(
                search,
                filtersParam,
                sortField,
                sort,
            );

            // Set headers for Excel file download
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename="notas-de-venta.xlsx"');
            res.setHeader('Content-Length', buffer.length);

            // Send the buffer
            res.send(buffer);
        } catch (error) {
            logger.error('[TransactionController] Export Excel failed:', error);
            res.status(500).json({
                success: false,
                message: 'Error al exportar a Excel',
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        }
    }

    /**
     * GET /transactions/sales
     * Lista ventas confirmadas con paginación, ordenamiento, búsqueda global y filtrado por columnas.
     * Query params:
     *  - page (default: 1)
     *  - limit (default: 25)
     *  - sortField (campo a ordenar, ej: customerName)
     *  - sort (asc|desc)
     *  - search (búsqueda global, aplicada a documentNumber/customerName/sellerName)
     *  - filtration (flag booleano para indicar que se aplicaron filtros)
     *  - filters (cadena: "columnA-valueA,columnB-valueB" donde los valores vienen codificados con encodeURIComponent)
     *  - userId (opcional, filtrar por vendedor)
     *
     * Ejemplo:
     * /admin/transactions/sales?limit=25&page=1&sort=asc&sortField=createdAt&filtration=true&filters=customerName-ju&search=987
     */
    @Get('sales')
    async getSales(
        @CurrentUser() user: AuthContext,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '25',
        @Query('sortField') sortField?: string,
        @Query('sort') sort?: string,
        @Query('search') search?: string,
        @Query('filters') filtersParam?: string,
        @Query('filtration') filtration?: string,
        @Query('userId') userId?: string,
    ) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
        const skip = (pageNum - 1) * pageSize;
        const sortOrder = (sort === 'desc' ? 'desc' : 'asc') as 'asc' | 'desc';

        // Load all sale transactions (confirmed invoices)
        let allData = await this.transactionService.findByType(TransactionType.SALE, user.role === UserRole.ADMIN ? userId : user.userId);

        // Build lightweight records to perform search/filter/sort/pagination in-memory
        const lightweight = allData.map((t) => {
            const items = t.metadata?.items ?? [];
            const itemsCount = items.length;
            const netAmount = t.metadata?.netAmount ?? (itemsCount > 0 ? items.reduce((s, it) => s + (it.total ?? 0), 0) : Math.round(t.amount / (1 + VAT_RATE)));
            const taxAmount = t.metadata?.taxAmount ?? (t.amount - netAmount);
            const customerPerson = (t as any).customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            const sellerPerson = (t as any).user?.person;
            const sellerName = (sellerPerson?.businessName ?? `${sellerPerson?.firstName ?? ''} ${sellerPerson?.lastName ?? ''}`.trim()) || (t as any).user?.userName || null;

            return {
                id: t.id,
                documentNumber: t.documentNumber,
                invoiceFolio: t.invoiceFolio,
                amount: t.amount,
                netAmount,
                taxAmount,
                itemsCount,
                customerName: customerName || (t as any).customer?.person?.firstName || null,
                sellerName,
                seller: {
                    id: (t as any).user?.id,
                    userName: (t as any).user?.userName,
                    person: (t as any).user?.person,
                },
                customer: t.customer,
                createdAt: t.createdAt,
                metadata: t.metadata,
                status: t.status,
                __original: t, // keep original reference for later media fetching
            };
        });

        // Parse filters param: "column-value,column2-value2" (values are URL-encoded)
        const filters: Record<string, string> = {};
        if (filtersParam) {
            const pairs = filtersParam.split(',').filter(Boolean);
            pairs.forEach((pair) => {
                const idx = pair.indexOf('-');
                if (idx > -1) {
                    const col = pair.substring(0, idx);
                    const val = decodeURIComponent(pair.substring(idx + 1));
                    filters[col] = val;
                }
            });
        }

        // Map of status labels (used for filtering by human-friendly label)
        const statusLabel: Record<string, string> = {
            OPEN: 'Pendiente',
            CONFIRMED: 'Procesada',
            PENDING: 'Pendiente',
            PAID: 'Pagada',
            VOIDED: 'Anulada',
            ARCHIVED: 'Archivada',
        };

        // Apply column filters and global search (both are case-insensitive)
        const searchLower = search ? String(search).trim().toLowerCase() : '';

        let filtered = lightweight.filter((rec) => {
            // Column filters
            for (const [col, val] of Object.entries(filters)) {
                const valLower = String(val).toLowerCase();
                if (col === 'status') {
                    const label = statusLabel[rec.status] || String(rec.status || '');
                    if (!String(rec.status || '').toLowerCase().includes(valLower) && !label.toLowerCase().includes(valLower)) {
                        return false;
                    }
                } else {
                    const fieldVal = (rec as any)[col];
                    if (fieldVal == null) return false;
                    if (!String(fieldVal).toLowerCase().includes(valLower)) return false;
                }
            }

            // Global search across selected fields
            if (searchLower) {
                const hay = [rec.documentNumber, rec.invoiceFolio, rec.customerName, rec.sellerName, (rec as any).metadata?.notes]
                    .filter(Boolean)
                    .map((v) => String(v).toLowerCase());

                const matches = hay.some((h) => h.includes(searchLower));
                if (!matches) return false;
            }

            return true;
        });

        // Apply sorting on the filtered set
        if (sortField) {
            filtered = filtered.sort((a, b) => {
                const aVal = (a as any)[sortField];
                const bVal = (b as any)[sortField];

                if (aVal == null && bVal == null) return 0;
                if (aVal == null) return sortOrder === 'asc' ? 1 : -1;
                if (bVal == null) return sortOrder === 'asc' ? -1 : 1;

                if (typeof aVal === 'string') {
                    return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
                }

                if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
                if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
                return 0;
            });
        }

        const total = filtered.length;

        // Paginate
        const pageSlice = filtered.slice(skip, skip + pageSize);

        // For the paged results, fetch attached media
        const mapped = await Promise.all(pageSlice.map(async (rec) => {
            let attachedMedia: any[] = [];
            try {
                attachedMedia = await this.getSaleOrderMediaService.execute(rec.id);
            } catch (err) {
                logger.warn(`[TransactionController] Failed to get media for sale ${rec.id}:`, err);
            }

            const attached = attachedMedia.map((m) => ({
                id: m.id,
                fileName: m.fileName,
                mimeType: m.mimeType,
                fileSize: m.size,
                fileUrl: m.cloudflareUrl || (m.localPath ? `/uploads${m.localPath}` : ''),
                uploadedAt: m.createdAt,
            }));

            // Fetch the original sale order document number
            let saleOrderDocumentNumber: string | null = null;
            try {
                const saleOrder = await this.transactionRepo.findOne({
                    where: { id: (rec as any).__original.relatedTransactionId },
                });
                if (saleOrder) {
                    saleOrderDocumentNumber = saleOrder.documentNumber || null;
                }
            } catch (err) {
                logger.warn(`[TransactionController] Failed to get sale order document for sale ${rec.id}:`, err);
            }

            return {
                id: rec.id,
                documentNumber: rec.documentNumber,
                invoiceFolio: rec.invoiceFolio,
                saleOrderDocumentNumber,
                amount: rec.amount,
                netAmount: rec.netAmount,
                taxAmount: rec.taxAmount,
                itemsCount: rec.itemsCount,
                customerName: rec.customerName,
                sellerName: rec.sellerName,
                seller: rec.seller,
                customer: rec.customer,
                createdAt: rec.createdAt,
                metadata: rec.metadata,
                status: rec.status,
                attachedMedia: attached,
                mediaCount: attached.length,
            };
        }));

        logger.log('[TransactionController] GET sales - Mapped response:', {
            count: mapped.length,
            total,
            page: pageNum,
            limit: pageSize,
            sample: mapped.slice(0, 2),
        });

        return {
            data: mapped,
            total,
            page: pageNum,
            limit: pageSize,
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/credit-notes
     * Lista notas de crédito emitidas
     */
    @Roles(UserRole.ADMIN)
    @Get('credit-notes')
    async getCreditNotes() {
        const data = await this.transactionService.findByType(TransactionType.CREDIT_NOTE);
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/received-payments
     * Lista pagos recibidos de clientes
     */
    @Roles(UserRole.ADMIN)
    @Get('received-payments')
    async getReceivedPayments() {
        const data = await this.transactionService.findByType(TransactionType.CUSTOMER_PAYMENT);

        const mapped = data.map((t) => {
            const customerPerson = (t as any).customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            const paymentMethod = t.paymentMethod || t.metadata?.bank || 'N/A';

            // Count attached media
            const attachedMedia = (t as any).attachedMedia || [];
            const mediaCount = attachedMedia.length;

            return {
                id: t.id,
                documentNumber: t.documentNumber,
                amount: t.amount,
                paymentMethod,
                customerName: customerName || null,
                createdAt: t.createdAt,
                status: t.status,
                mediaCount,
                attachedMedia: attachedMedia.map((m: any) => ({
                    id: m.id,
                    fileName: m.fileName,
                    mimeType: m.mimeType,
                    size: m.size,
                    uploadedAt: m.uploadedAt,
                })),
            };
        });

        return { data: mapped, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/pending-payments-summary
     * Resumen total por cliente de deudas pendientes.
     * Filtra por el usuario actual (vendedor) a menos que sea ADMIN
     */
    @Get('pending-payments-summary')
    async pendingPaymentsSummary(@Req() req: any) {
        const userId = req.user?.userId;
        const role = req.user?.role;
        
        if (!userId) {
            throw new BadRequestException('Usuario no identificado');
        }
        
        // Admin sees all accounts receivable, sellers see only theirs
        const userIdFilter = role === 'ADMIN' ? undefined : userId;
        
        const data = await this.getPendingPaymentsSummaryService.execute(userIdFilter);
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/pending-commitments-by-customer/:customerId
     * Obtiene todos los compromisos de pago pendientes de un cliente específico
     * Solo devuelve compromisos del vendedor actual (a menos que sea ADMIN)
     * Status filtrados: PENDING, PARTIALLY_PAID
     */
    @Get('pending-commitments-by-customer/:customerId')
    async getPendingCommitmentsByCustomer(
        @Param('customerId', ParseUUIDPipe) customerId: string,
        @Req() req: any,
    ) {
        const userId = req.user?.userId;
        const role = req.user?.role;
        
        if (!userId) {
            throw new BadRequestException('Usuario no identificado');
        }
        
        // Solo vendedores ven sus propios compromisos (a menos que sean ADMIN)
        const userIdFilter = role === 'ADMIN' ? undefined : userId;
        
        const data = await this.getPendingCommitmentsByCustomerService.execute(
            customerId,
            userIdFilter,
        );
        
        return {
            data,
            count: data.length,
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/sales-summary
     * Ventas por día desde la fecha indicada (query param `from`).
     * Optional query param `userId` to filter by vendedor
     */
    @Get('sales-summary')
    async salesSummary(
        @Query('from') from: string,
        @Query('userId') userId: string | undefined,
        @CurrentUser() user: AuthContext,
    ) {
        const date = from ? new Date(from) : new Date();
        const scopedUserId = user.role === UserRole.ADMIN ? userId : user.userId;
        const data = await this.transactionService.getSalesSummary(date, scopedUserId);
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/salesperson-cash
     * Obtiene movimientos de caja de vendedores (transacciones en efectivo)
     */
    @Get('salesperson-cash')
    async getSalespersonCash(@CurrentUser() user: AuthContext) {
        const all = await this.transactionService.getSalespersonCash();
        const data = user.role === UserRole.ADMIN ? all : all.filter((item: any) => item.userId === user.userId);
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/customer/:customerId/statement
     * Obtiene el estado de cuenta de un cliente
     */
    /** SELLER may only collect debts whose customer is assigned to them. */
    private async assertDebtAccess(debtCommitmentId: string, user: AuthContext): Promise<void> {
        if (user.role === UserRole.ADMIN) return;
        const debt = await this.dataSource.getRepository(DebtCommitment).findOne({
            where: { id: debtCommitmentId },
            relations: ['transaction', 'transaction.customer', 'transaction.customer.assignedSeller', 'transaction.customer.assignedSeller.user'],
        });
        const assignedUserId = debt?.transaction?.customer?.assignedSeller?.user?.id;
        if (!debt || assignedUserId !== user.userId) {
            throw new NotFoundException('Deuda no encontrada');
        }
    }

    /** SELLER may read statements and debts only for customers assigned to them. */
    private async assertCustomerAccess(customerId: string, user: AuthContext): Promise<void> {
        if (user.role === UserRole.ADMIN) return;
        const customer = await this.dataSource.getRepository(Customer).findOne({
            where: { id: customerId },
            relations: ['assignedSeller', 'assignedSeller.user'],
        });
        if (!customer || customer.assignedSeller?.user?.id !== user.userId) {
            throw new NotFoundException('Cliente no encontrado');
        }
    }

    @Get('customer/:customerId/statement')
    async getCustomerStatement(
        @Param('customerId', ParseUUIDPipe) customerId: string,
        @CurrentUser() user: AuthContext,
    ) {
        await this.assertCustomerAccess(customerId, user);
        return {
            data: await this.transactionService.getCustomerStatement(customerId),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/customer/:customerId/pending-debts
     * Obtiene compromisos de deuda pendientes de un cliente
     */
    @Get('customer/:customerId/pending-debts')
    async getPendingDebts(
        @Param('customerId', ParseUUIDPipe) customerId: string,
        @CurrentUser() user: AuthContext,
    ) {
        await this.assertCustomerAccess(customerId, user);
        return {
            data: await this.transactionService.getPendingDebts(customerId),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/sale-orders/:saleOrderId/media
     * Obtener archivos adjuntos de una nota de venta
     * - Solo imágenes y PDFs
     * - Incluye URLs de descarga
     */
    @Get('sale-orders/:saleOrderId/media')
    async getSaleOrderMedia(
        @Param('saleOrderId', ParseUUIDPipe) saleOrderId: string,
        @CurrentUser() user: AuthContext,
    ) {
        await this.assertCanManageSaleOrder(saleOrderId, user);
        const media = await this.transactionService.getSaleOrderMedia(saleOrderId);
        return {
            data: media,
            count: media.length,
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions
     * Lista todas las transacciones
     */
    @Roles(UserRole.ADMIN)
    @Get()
    async findAll() {
        return {
            data: await this.transactionService.findAll(),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/:id
     * Obtiene una transacción específica con todas sus relaciones
     */
    /**
     * GET /transactions/:id/pdf
     * Nota de venta as PDF. A seller gets only the notes they created.
     */
    @Get(':id/pdf')
    async downloadSaleOrderPdf(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthContext,
        @Response() res: ExpressResponse,
    ) {
        const transaction = await this.dataSource.getRepository(Transaction).findOne({ where: { id } });
        if (!transaction || (user.role !== UserRole.ADMIN && transaction.userId !== user.userId)) {
            throw new NotFoundException('Transacción no encontrada');
        }
        if (transaction.type !== TransactionType.SALE_ORDER) {
            throw new BadRequestException('Solo las notas de venta tienen PDF');
        }
        const doc = await this.generateTransactionPdfService.execute(id);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${transaction.documentNumber}.pdf"`);
        doc.pipe(res);
    }

    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthContext) {
        const data = await this.transactionService.findOne(id);
        if (user.role !== UserRole.ADMIN && data?.userId !== user.userId) {
            throw new NotFoundException('Transacción no encontrada');
        }
        return {
            data,
            timestamp: new Date().toISOString(),
        };
    }
}
