import { Logger, Controller, Get, Post, Delete, Body, Param, UseGuards, ParseUUIDPipe, Query, Req, Response } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionService } from '../application/transaction.service';
import { GetSaleOrderMediaService } from '../application/get-sale-order-media.service';
import { ConvertSaleOrderToSaleService } from '../application/convert-sale-order-to-sale.service';
import { ExportSaleOrdersExcelService } from '../application/export-sale-orders-excel.service';
import { Transaction } from '../domain/transaction.entity';
import { VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType } from '@shared/enums/transaction.enums';
import { CreateSaleOrderWithMediaDto } from '../application/dto/create-sale-order-with-media.dto';
import { AttachMediaToSaleOrderDto } from '../application/dto/attach-media-to-sale-order.dto';
import { ConvertSaleOrderToSaleDto } from '../application/dto/convert-sale-order-to-sale.dto';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { TransactionAccessService } from '../application/transaction-access.service';
import { AuthenticatedRequest } from '@shared/types/authenticated-request';

const logger = new Logger('SaleOrdersController');

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class SaleOrdersController {
    constructor(
        private readonly transactionService: TransactionService,
        private readonly getSaleOrderMediaService: GetSaleOrderMediaService,
        private readonly convertSaleOrderToSaleService: ConvertSaleOrderToSaleService,
        private readonly exportSaleOrdersExcelService: ExportSaleOrdersExcelService,
        @InjectRepository(Transaction)
        private readonly transactionRepo: Repository<Transaction>,
        private readonly access: TransactionAccessService,
    ) {}

    /**
     * POST /transactions/sale-order
     * Crea una nota de venta (borrador)
     * userId es extraído automáticamente del JWT
     * Opcionalmente: incluir mediaIds para adjuntar archivos
     */
    @Post('sale-order')
    async createSaleOrder(@Body() dto: CreateSaleOrderWithMediaDto, @Req() req: AuthenticatedRequest) {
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
        @Req() req: AuthenticatedRequest,
    ) {
        const sellerId = req.user?.userId;
        await this.access.assertCanManageSaleOrder(id, req.user);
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
        await this.access.assertCanManageSaleOrder(saleOrderId, user);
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
        await this.access.assertCanManageSaleOrder(saleOrderId, user);
        await this.transactionService.deleteSaleOrderMedia(mediaId);
        
        return {
            message: 'Media removed from sale order',
            timestamp: new Date().toISOString(),
        };
    }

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
        const allData = (await this.transactionService.findByType(TransactionType.SALE_ORDER)).filter(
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
        await this.access.assertCanManageSaleOrder(saleOrderId, user);
        const media = await this.transactionService.getSaleOrderMedia(saleOrderId);
        return {
            data: media,
            count: media.length,
            timestamp: new Date().toISOString(),
        };
    }
}
