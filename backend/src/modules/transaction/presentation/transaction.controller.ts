import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    UseGuards,
    ParseUUIDPipe,
} from '@nestjs/common';
import { TransactionService } from '../application/transaction.service';
import { CreateSaleOrderDto } from '../application/dto/create-sale-order.dto';
import { CreateSaleDto } from '../application/dto/create-sale.dto';
import { CreatePaymentDto } from '../application/dto/create-payment.dto';
import { VoidTransactionDto } from '../application/dto/void-transaction.dto';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionController {
    constructor(private readonly transactionService: TransactionService) {}

    /**
     * POST /transactions/sale-order
     * Crea una nota de venta (borrador)
     */
    @Post('sale-order')
    async createSaleOrder(@Body() dto: CreateSaleOrderDto) {
        return {
            data: await this.transactionService.createSaleOrder(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/sale
     * Crea una venta confirmada (afecta contabilidad)
     */
    @Post('sale')
    async createSale(@Body() dto: CreateSaleDto) {
        return {
            data: await this.transactionService.createSale(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/payment
     * Registra un pago de cliente
     */
    @Post('payment')
    async createPayment(@Body() dto: CreatePaymentDto) {
        return {
            data: await this.transactionService.createPayment(dto),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * POST /transactions/void
     * Anula una transacción
     */
    @Post('void')
    async voidTransaction(@Body() dto: VoidTransactionDto) {
        return {
            data: await this.transactionService.voidTransaction(dto),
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
}
