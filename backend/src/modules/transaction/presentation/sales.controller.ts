import { Logger, Controller, Get, Post, Body, Param, UseGuards, ParseUUIDPipe, Query, Req, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionService } from '../application/transaction.service';
import { GetSaleOrderMediaService } from '../application/get-sale-order-media.service';
import { GetPendingPaymentsSummaryService } from '../application/get-pending-payments-summary.service';
import { GetPendingCommitmentsByCustomerService } from '../application/get-pending-commitments-by-customer.service';
import { Transaction } from '../domain/transaction.entity';
import { VAT_RATE } from '@shared/constants/account-codes';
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
        const allData = await this.transactionService.findByType(TransactionType.SALE, user.role === UserRole.ADMIN ? userId : user.userId);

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
    async pendingPaymentsSummary(@Req() req: AuthenticatedRequest) {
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
        const all = await this.transactionService.getSalespersonCash();
        const data = user.role === UserRole.ADMIN ? all : all.filter((item: any) => item.userId === user.userId);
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
