import { Audit } from '@modules/audit/application/audit.decorator';
import { Logger, Controller, Get, Post, Body, Param, UseGuards, ParseUUIDPipe, Query, Req, BadRequestException } from '@nestjs/common';
import { ListTransactionsPageService, toListRecord } from '../application/list-transactions-page.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Media } from '../../media/domain/media.entity';
import { TransactionService } from '../application/transaction.service';
import { GetSaleOrderMediaService } from '../application/get-sale-order-media.service';
import { GetPendingPaymentsSummaryService } from '../application/get-pending-payments-summary.service';
import { GetPendingCommitmentsByCustomerService } from '../application/get-pending-commitments-by-customer.service';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { CreateSaleDto } from '../application/dto/create-sale.dto';
import { CreatePaymentDto } from '../application/dto/create-payment.dto';
import { VoidTransactionDto } from '../application/dto/void-transaction.dto';
import { CreateCreditNoteDto } from '../application/dto/create-credit-note.dto';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { CashFlowService } from '../application/reports/cash-flow.service';
import { UserRole } from '@modules/user/domain/user.entity';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { TransactionAccessService } from '../application/transaction-access.service';
import { AuthenticatedRequest } from '@shared/types/authenticated-request';

const logger = new Logger('SalesController');

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class SalesController {
    constructor(
        private readonly transactionService: TransactionService,
        private readonly listTransactionsPage: ListTransactionsPageService,
        @InjectRepository(Media)
        private readonly mediaRepo: Repository<Media>,
        private readonly getSaleOrderMediaService: GetSaleOrderMediaService,
        private readonly getPendingPaymentsSummaryService: GetPendingPaymentsSummaryService,
        private readonly getPendingCommitmentsByCustomerService: GetPendingCommitmentsByCustomerService,
        @InjectRepository(Transaction)
        private readonly transactionRepo: Repository<Transaction>,
        private readonly access: TransactionAccessService,
        private readonly cashFlowService: CashFlowService,
    ) {}

    /**
     * POST /transactions/sale
     * Crea una venta confirmada (afecta contabilidad)
     * userId es extraído automáticamente del JWT
     */
    @Audit({ action: 'sale.create', entityType: 'Transaction', fields: ['customerId', 'amount'] })
    @Post('sale')
    async createSale(@Body() dto: CreateSaleDto, @Req() req: AuthenticatedRequest) {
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
    @Audit({ action: 'payment.create', entityType: 'Transaction', fields: ['debtCommitmentId', 'amount', 'paymentMethod', 'reference'] })
    @Post('payment')
    async createPayment(@Body() dto: CreatePaymentDto, @Req() req: AuthenticatedRequest) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        await this.access.assertDebtAccess(dto.debtCommitmentId, req.user as AuthContext);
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
    @Audit({ action: 'payment.create_many', entityType: 'Transaction', fields: ['customerId', 'amount'] })
    @Post('payments')
    async createPaymentAlias(@Body() dto: CreatePaymentDto, @Req() req: AuthenticatedRequest) {
        // Extract userId from JWT token (set by JwtAuthGuard)
        await this.access.assertDebtAccess(dto.debtCommitmentId, req.user as AuthContext);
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
    @Audit({ action: 'transaction.void', entityType: 'Transaction', fields: ['transactionId', 'reason'] })
    @Post('void')
    async voidTransaction(@Body() dto: VoidTransactionDto, @Req() req: AuthenticatedRequest) {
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
    @Audit({ action: 'credit_note.create', entityType: 'Transaction', fields: ['originalTransactionId', 'amount', 'reason'] })
    @Post('credit-note')
    async createCreditNote(@Body() dto: CreateCreditNoteDto) {
        return {
            data: await this.transactionService.createCreditNote(dto),
            timestamp: new Date().toISOString(),
        };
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
     *  - from / to (opcionales, fechas ISO: solo ventas creadas dentro del rango)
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
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
        const sortOrder = (sort === 'desc' ? 'desc' : 'asc') as 'asc' | 'desc';

        // Búsqueda, filtros, orden y paginación se resuelven en SQL: solo se leen las filas de la página.
        const { items, total } = await this.listTransactionsPage.execute({
            type: TransactionType.SALE,
            userId: user.role === UserRole.ADMIN ? userId : user.userId,
            page: pageNum,
            limit: pageSize,
            sortField,
            sortOrder,
            search,
            filters: filtersParam,
            searchInvoiceFolio: true,
            from: validDate(from),
            to: validDate(to),
        });
        const pageSlice = items.map((t) => toListRecord(t));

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
    async getCreditNotes(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '25',
        @Query('sortField') sortField?: string,
        @Query('sort') sort?: string,
        @Query('search') search?: string,
        @Query('filters') filtersParam?: string,
    ) {
        const result = await this.listTransactionsPage.execute({
            type: TransactionType.CREDIT_NOTE,
            page: parseInt(page, 10) || 1,
            limit: parseInt(limit, 10) || 25,
            sortField,
            sortOrder: sort === 'desc' ? 'desc' : 'asc',
            search,
            filters: filtersParam,
        });
        return {
            data: result.items,
            total: result.total,
            page: result.page,
            limit: result.limit,
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /transactions/received-payments
     * Lista pagos recibidos de clientes, con paginación, orden, búsqueda y filtros en SQL.
     */
    @Roles(UserRole.ADMIN)
    @Get('received-payments')
    async getReceivedPayments(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '25',
        @Query('sortField') sortField?: string,
        @Query('sort') sort?: string,
        @Query('search') search?: string,
        @Query('filters') filtersParam?: string,
    ) {
        const result = await this.listTransactionsPage.execute({
            type: TransactionType.CUSTOMER_PAYMENT,
            page: parseInt(page, 10) || 1,
            limit: parseInt(limit, 10) || 25,
            sortField,
            sortOrder: sort === 'desc' ? 'desc' : 'asc',
            search,
            filters: filtersParam,
        });

        // Comprobantes adjuntos: el cobro guarda los ids en metadata.mediaIds; se leen todos juntos.
        const mediaIds = [...new Set(result.items.flatMap((t) => t.metadata?.mediaIds ?? []))];
        const media = mediaIds.length ? await this.mediaRepo.find({ where: { id: In(mediaIds) } }) : [];
        const mediaById = new Map(media.map((m) => [m.id, m]));

        const mapped = result.items.map((t) => {
            const customerPerson = t.customer?.person;
            const customerName = customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
            const paymentMethod = t.paymentMethod || t.metadata?.bank || 'N/A';
            const attachedMedia = (t.metadata?.mediaIds ?? []).map((id) => mediaById.get(id)).filter((m): m is Media => !!m);

            return {
                id: t.id,
                documentNumber: t.documentNumber,
                amount: t.amount,
                paymentMethod,
                customerName: customerName || null,
                createdAt: t.createdAt,
                status: t.status,
                mediaCount: attachedMedia.length,
                attachedMedia: attachedMedia.map((m) => ({
                    id: m.id,
                    fileName: m.fileName,
                    mimeType: m.mimeType,
                    size: m.size,
                    uploadedAt: m.createdAt,
                })),
            };
        });

        return { data: mapped, total: result.total, page: result.page, limit: result.limit, timestamp: new Date().toISOString() };
    }

    /**
     * GET /transactions/pending-payments-summary
     * Resumen total por cliente de deudas pendientes.
     * Filtra por el usuario actual (vendedor) a menos que sea ADMIN.
     * Sin `page` ni `limit` devuelve todo (los reportes necesitan el conjunto completo); con alguno
     * de los dos devuelve una página y, además, `total` y `totalPending` (suma de todas las páginas).
     */
    @Get('pending-payments-summary')
    async pendingPaymentsSummary(
        @Req() req: AuthenticatedRequest,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('sortField') sortField?: string,
        @Query('sort') sort?: string,
    ) {
        const userId = req.user?.userId;
        const role = req.user?.role;
        
        if (!userId) {
            throw new BadRequestException('Usuario no identificado');
        }
        
        // Admin sees all accounts receivable, sellers see only theirs
        const userIdFilter = role === 'ADMIN' ? undefined : userId;
        
        if (page !== undefined || limit !== undefined) {
            const result = await this.getPendingPaymentsSummaryService.executePage({
                userId: userIdFilter,
                page: parseInt(page ?? '1', 10) || 1,
                limit: parseInt(limit ?? '25', 10) || 25,
                sortField,
                sortOrder: sort === 'desc' ? 'desc' : 'asc',
            });
            return { ...result, timestamp: new Date().toISOString() };
        }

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
        @Req() req: AuthenticatedRequest,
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
    /**
     * GET /transactions/cash-flow?from=YYYY-MM-DD&to=YYYY-MM-DD
     * Flujo de caja diario (solo admin): cobros a clientes vs pagos a proveedores.
     */
    @Get('cash-flow')
    @Roles(UserRole.ADMIN)
    async cashFlow(@Query('from') from: string, @Query('to') to: string) {
        return this.cashFlowService.execute(from, to);
    }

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
        // El vendedor solo lee lo suyo: se filtra en la consulta, no después de cargar el historial de todos.
        const data = await this.transactionService.getSalespersonCash(user.role === UserRole.ADMIN ? undefined : user.userId);
        return { data, timestamp: new Date().toISOString() };
    }

    @Get('customer/:customerId/statement')
    async getCustomerStatement(
        @Param('customerId', ParseUUIDPipe) customerId: string,
        @CurrentUser() user: AuthContext,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        await this.access.assertCustomerAccess(customerId, user);
        return {
            data: await this.transactionService.getCustomerStatement(
                customerId,
                page ? Number(page) : undefined,
                limit ? Number(limit) : undefined,
            ),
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
        await this.access.assertCustomerAccess(customerId, user);
        return {
            data: await this.transactionService.getPendingDebts(customerId),
            timestamp: new Date().toISOString(),
        };
    }
}

/** Fecha ISO válida o undefined: un valor mal escrito no debe tumbar el listado. */
function validDate(value?: string): Date | undefined {
    if (!value) return undefined;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d;
}
