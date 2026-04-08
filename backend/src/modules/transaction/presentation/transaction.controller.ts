import {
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
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TransactionService } from '../application/transaction.service';
import { GetSaleOrderMediaService } from '../application/get-sale-order-media.service';
import { ConvertSaleOrderToSaleService } from '../application/convert-sale-order-to-sale.service';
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

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionController {
    constructor(
        private readonly transactionService: TransactionService,
        private readonly getSaleOrderMediaService: GetSaleOrderMediaService,
        private readonly convertSaleOrderToSaleService: ConvertSaleOrderToSaleService,
        private readonly eventEmitter: EventEmitter2,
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
        console.log('[TransactionController] POST sale-order - User from JWT:', { userId, userName: req.user?.userName });
        
        if (!userId) {
            console.error('[TransactionController] POST sale-order - No userId in JWT');
            throw new Error('No user ID found in authorization token');
        }
        
        dto.userId = userId;
        console.log('[TransactionController] POST sale-order - Creating with:', { 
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
        @Req() req: any,
    ) {
        const sellerId = req.user?.userId;
        console.log('[TransactionController] POST sale-orders/:id/convert-to-sale', {
            saleOrderId: id,
            paymentTermsCount: dto.paymentTerms.length,
            invoiceMediaId: dto.invoiceMediaId,
            sellerId,
        });

        try {
            const converted = await this.convertSaleOrderToSaleService.execute(dto, sellerId);
            
            console.log('[TransactionController] Conversion successful', {
                transactionId: converted.id,
                invoiceNumber: converted.metadata?.invoiceNumber,
            });

            // Emit sale.confirmed event to trigger listeners (notifications, accounting)
            const invoiceNumber = converted.metadata?.invoiceNumber;
            const originalDocumentNumber = converted.documentNumber;
            const customerName = converted.customer?.person?.businessName 
                || `${converted.customer?.person?.firstName || ''} ${converted.customer?.person?.lastName || ''}`.trim()
                || 'Cliente';
            
            this.eventEmitter.emit('sale.confirmed', {
                userId: sellerId,
                saleId: converted.id,
                documentNumber: invoiceNumber,
                customerName,
                amount: converted.amount,
                originalDocumentNumber,
            });

            console.log('[TransactionController] sale.confirmed event emitted', {
                saleId: converted.id,
                invoiceNumber,
            });

            return {
                success: true,
                transactionId: converted.id,
                documentNumber: converted.documentNumber,
                invoiceNumber: converted.metadata?.invoiceNumber,
                data: converted,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error('[TransactionController] Conversion failed:', error);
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
    ) {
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
    ) {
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
     * Lista notas de venta (borradores)
     */
    @Get('sale-orders')
    async getSaleOrders() {
        const data = await this.transactionService.findByType(TransactionType.SALE_ORDER);
        console.log('[TransactionController] GET sale-orders - Raw data from service:', {
            count: data.length,
            hasRelations: data.map(t => ({
                id: t.id,
                hasUser: !!(t as any).user,
                userId: (t as any).userId,
            }))
        });

        const mapped = await Promise.all(data.map(async (t) => {
            const items = t.metadata?.items ?? [];
            const itemsCount = items.length;
            const netAmount = t.metadata?.netAmount ?? (itemsCount > 0 ? items.reduce((s, it) => s + (it.total ?? 0), 0) : Math.round(t.amount / (1 + VAT_RATE)));
            const taxAmount = t.metadata?.taxAmount ?? (t.amount - netAmount);
            const customerPerson = (t as any).customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            
            // Get seller (user) name
            const sellerPerson = (t as any).user?.person;
            const sellerName = (sellerPerson?.businessName ?? `${sellerPerson?.firstName ?? ''} ${sellerPerson?.lastName ?? ''}`.trim()) || (t as any).user?.userName || null;

            // Obtener archivos adjuntos
            let attachedMedia = [];
            try {
                attachedMedia = await this.getSaleOrderMediaService.execute(t.id);
            } catch (err) {
                console.warn(`[TransactionController] Failed to get media for sale order ${t.id}:`, err);
            }

            const mapped = {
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
                attachedMedia: attachedMedia.map(m => ({
                    id: m.id,
                    fileName: m.fileName,
                    mimeType: m.mimeType,
                    fileSize: m.size,
                    fileUrl: m.cloudflareUrl || (m.localPath ? `/uploads${m.localPath}` : ''),
                    uploadedAt: m.createdAt,
                })),
                mediaCount: attachedMedia.length,
            };
            
            if (!sellerName || sellerName === '-') {
                console.warn('[TransactionController] GET sale-orders - No seller name mapped:', {
                    transactionId: t.id,
                    documentNumber: t.documentNumber,
                    sellerName,
                    userId: (t as any).userId,
                    user: (t as any).user,
                    userPerson: (t as any).user?.person,
                });
            }

            return mapped;
        }));

        console.log('[TransactionController] GET sale-orders - Mapped response:', {
            count: mapped.length,
            sample: mapped.slice(0, 2),
        });

        return { data: mapped, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/sales
     * Lista ventas confirmadas
     * Optional query param: userId (filtrar por vendedor)
     */
    @Get('sales')
    async getSales(@Query('userId') userId?: string) {
        const data = await this.transactionService.findByType(TransactionType.SALE, userId);

        const mapped = data.map((t) => {
            const items = t.metadata?.items ?? [];
            const itemsCount = items.length;
            const netAmount = t.metadata?.netAmount ?? (itemsCount > 0 ? items.reduce((s, it) => s + (it.total ?? 0), 0) : Math.round(t.amount / (1 + VAT_RATE)));
            const taxAmount = t.metadata?.taxAmount ?? (t.amount - netAmount);
            const customerPerson = (t as any).customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            
            // Get seller (user) name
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
                createdAt: t.createdAt,
                metadata: t.metadata,
                status: t.status,
            };
        });

        return { data: mapped, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/credit-notes
     * Lista notas de crédito emitidas
     */
    @Get('credit-notes')
    async getCreditNotes() {
        const data = await this.transactionService.findByType(TransactionType.CREDIT_NOTE);
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/received-payments
     * Lista pagos recibidos de clientes
     */
    @Get('received-payments')
    async getReceivedPayments() {
        const data = await this.transactionService.findByType(TransactionType.CUSTOMER_PAYMENT);

        const mapped = data.map((t) => {
            const customerPerson = (t as any).customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            const paymentMethod = t.paymentMethod || t.metadata?.bank || 'N/A';

            return {
                id: t.id,
                documentNumber: t.documentNumber,
                amount: t.amount,
                paymentMethod,
                customerName: customerName || null,
                createdAt: t.createdAt,
                status: t.status,
            };
        });

        return { data: mapped, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/pending-payments-summary
     * Resumen total por cliente de deudas pendientes.
     */
    @Get('pending-payments-summary')
    async pendingPaymentsSummary() {
        const data = await this.transactionService.getPendingPaymentsSummary();
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/sales-summary
     * Ventas por día desde la fecha indicada (query param `from`).
     * Optional query param `userId` to filter by vendedor
     */
    @Get('sales-summary')
    async salesSummary(@Query('from') from: string, @Query('userId') userId?: string) {
        const date = from ? new Date(from) : new Date();
        const data = await this.transactionService.getSalesSummary(date, userId);
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/salesperson-cash
     * Obtiene movimientos de caja de vendedores (transacciones en efectivo)
     */
    @Get('salesperson-cash')
    async getSalespersonCash() {
        const data = await this.transactionService.getSalespersonCash();
        return { data, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/customer/:customerId/statement
     * Obtiene el estado de cuenta de un cliente
     */
    @Get('customer/:customerId/statement')
    async getCustomerStatement(
        @Param('customerId', ParseUUIDPipe) customerId: string,
    ) {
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
    ) {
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
    ) {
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
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string) {
        return {
            data: await this.transactionService.findOne(id),
            timestamp: new Date().toISOString(),
        };
    }
}
