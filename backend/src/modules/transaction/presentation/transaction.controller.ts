import { Controller, Get, Param, UseGuards, ParseUUIDPipe, BadRequestException, NotFoundException, Response, Query } from '@nestjs/common';
import { TransactionService } from '../application/transaction.service';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { DataSource } from 'typeorm';
import type { Response as ExpressResponse } from 'express';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../application/list-all-transactions.service';
import { GenerateTransactionPdfService } from '../application/generate-transaction-pdf.service';


@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionController {
    constructor(
    private readonly dataSource: DataSource,
        private readonly generateTransactionPdfService: GenerateTransactionPdfService,
        private readonly transactionService: TransactionService,
    ) {}

    /**
     * GET ALL - Specific routes must come BEFORE generic :id route
     */

    /**
     * GET /transactions
     * Lista todas las transacciones
     */
    @Roles(UserRole.ADMIN)
    @Get()
    async findAll(@Query('limit') limit?: string, @Query('offset') offset?: string) {
        const pageSize = Math.min(Math.max(parseInt(limit ?? '', 10) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
        const start = Math.max(parseInt(offset ?? '', 10) || 0, 0);
        const page = await this.transactionService.findAll(pageSize, start);
        return {
            ...page,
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

    /**
     * GET /transactions/:id/receipt
     * Recibo de un cobro de cliente en PDF. Un vendedor solo obtiene los cobros que registró.
     */
    @Get(':id/receipt')
    async downloadPaymentReceipt(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthContext,
        @Response() res: ExpressResponse,
    ) {
        const transaction = await this.dataSource.getRepository(Transaction).findOne({ where: { id } });
        if (!transaction || (user.role !== UserRole.ADMIN && transaction.userId !== user.userId)) {
            throw new NotFoundException('Transacción no encontrada');
        }
        if (transaction.type !== TransactionType.CUSTOMER_PAYMENT) {
            throw new BadRequestException('Solo los cobros de clientes tienen recibo');
        }
        const doc = await this.generateTransactionPdfService.executeReceipt(id);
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
