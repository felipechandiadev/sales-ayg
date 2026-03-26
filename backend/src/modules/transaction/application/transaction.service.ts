import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { Product } from '../../product/domain/product.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VoidTransactionDto } from './dto/void-transaction.dto';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';

@Injectable()
export class TransactionService {
    constructor(
        @InjectRepository(Transaction)
        private readonly transactionRepo: Repository<Transaction>,
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,
        @InjectRepository(DebtCommitment)
        private readonly debtRepo: Repository<DebtCommitment>,
        @InjectRepository(Ledger)
        private readonly ledgerRepo: Repository<Ledger>,
        @InjectRepository(Customer)
        private readonly customerRepo: Repository<Customer>,
        private readonly dataSource: DataSource,
    ) {}

    /**
     * Genera número de documento único
     */
    private async generateDocumentNumber(
        prefix: string,
        manager: EntityManager,
    ): Promise<string> {
        const lastTransaction = await manager
            .getRepository(Transaction)
            .createQueryBuilder('t')
            .where('t.documentNumber LIKE :prefix', { prefix: `${prefix}-%` })
            .orderBy('t.createdAt', 'DESC')
            .getOne();

        let sequence = 1;
        if (lastTransaction) {
            const lastNumber = parseInt(
                lastTransaction.documentNumber.split('-')[1],
                10,
            );
            sequence = lastNumber + 1;
        }

        return `${prefix}-${String(sequence).padStart(6, '0')}`;
    }

    /**
     * Crea una nota de venta (SALE_ORDER) - borrador sin afectar contabilidad
     */
    async createSaleOrder(dto: CreateSaleOrderDto): Promise<Transaction> {
        return await this.dataSource.transaction(async (manager) => {
            // Validar cliente existe
            const customer = await manager
                .getRepository(Customer)
                .findOne({ where: { id: dto.customerId } });
            if (!customer) {
                throw new NotFoundException('Cliente no encontrado');
            }

            // Generar documento
            const documentNumber = await this.generateDocumentNumber('NV', manager);

            const transaction = manager.getRepository(Transaction).create({
                documentNumber,
                type: TransactionType.SALE_ORDER,
                status: TransactionStatus.OPEN,
                customerId: dto.customerId,
                userId: dto.userId,
                amount: dto.amount,
                paymentMethod: dto.paymentMethod,
                metadata: dto.metadata,
            });

            return await manager.getRepository(Transaction).save(transaction);
        });
    }

    /**
     * Crea una venta confirmada (SALE) - afecta contabilidad y crea deuda
     */
    async createSale(dto: CreateSaleDto): Promise<Transaction> {
        return await this.dataSource.transaction(async (manager) => {
            // Validar cliente existe
            const customer = await manager
                .getRepository(Customer)
                .findOne({ where: { id: dto.customerId } });
            if (!customer) {
                throw new NotFoundException('Cliente no encontrado');
            }

            // Validar que suma de paymentTerms = amount total
            const totalTerms = dto.paymentTerms.reduce((acc, term) => acc + term.amount, 0);
            if (Math.abs(totalTerms - dto.amount) > 0.01) {
                throw new BadRequestException(
                    'La suma de los términos de pago no coincide con el monto total',
                );
            }

            // Generar documento
            const documentNumber = await this.generateDocumentNumber('VTA', manager);

            // Crear transacción
            const transaction = manager.getRepository(Transaction).create({
                documentNumber,
                type: TransactionType.SALE,
                status: TransactionStatus.PENDING,
                customerId: dto.customerId,
                userId: dto.userId,
                amount: dto.amount,
                metadata: dto.metadata,
            });

            const savedTransaction = await manager
                .getRepository(Transaction)
                .save(transaction);

            // Crear compromisos de deuda
            for (const term of dto.paymentTerms) {
                const commitment = manager.getRepository(DebtCommitment).create({
                    transactionId: savedTransaction.id,
                    dueDate: new Date(term.dueDate),
                    amount: term.amount,
                    status: DebtStatus.PENDING,
                    paymentMethod: term.paymentMethod,
                    referenceNumber: term.metadata?.checkNumber,
                });
                await manager.getRepository(DebtCommitment).save(commitment);
            }

            // Calcular montos (neto e IVA)
            const netAmount = dto.metadata?.netAmount ?? dto.amount / (1 + VAT_RATE);
            const taxAmount = dto.metadata?.taxAmount ?? dto.amount - netAmount;

            // Crear asientos contables (doble partida)
            const ledgerEntries = [];

            // 1. CRÉDITO: Ventas (Ingreso) - Neto
            ledgerEntries.push(
                manager.getRepository(Ledger).create({
                    accountCode: AccountCodes.SALES,
                    debit: 0,
                    credit: netAmount,
                    transactionId: savedTransaction.id,
                    customerId: dto.customerId,
                    description: `Venta ${documentNumber}`,
                }),
            );

            // 2. CRÉDITO: IVA Débito Fiscal
            ledgerEntries.push(
                manager.getRepository(Ledger).create({
                    accountCode: AccountCodes.VAT_PAYABLE,
                    debit: 0,
                    credit: taxAmount,
                    transactionId: savedTransaction.id,
                    description: `IVA Venta ${documentNumber}`,
                }),
            );

            // 3. DÉBITO: Cuentas por Cobrar o Cheques (según forma de pago)
            for (const term of dto.paymentTerms) {
                let accountCode = AccountCodes.ACCOUNTS_RECEIVABLE;

                // Si es cheque a fecha, usar cuenta de cheques por cobrar
                if (term.paymentMethod === PaymentMethod.CHECK) {
                    accountCode = AccountCodes.CHECKS_RECEIVABLE;
                }

                ledgerEntries.push(
                    manager.getRepository(Ledger).create({
                        accountCode,
                        debit: term.amount,
                        credit: 0,
                        transactionId: savedTransaction.id,
                        customerId: dto.customerId,
                        description: `Cta. Cte. ${documentNumber} - Vence ${term.dueDate}`,
                    }),
                );
            }

            await manager.getRepository(Ledger).save(ledgerEntries);

            // Actualizar saldo del cliente
            customer.currentBalance = (customer.currentBalance ?? 0) + dto.amount;
            await manager.getRepository(Customer).save(customer);

            return savedTransaction;
        });
    }

    /**
     * Registra un pago de cliente (CUSTOMER_PAYMENT)
     */
    async createPayment(dto: CreatePaymentDto): Promise<Transaction> {
        return await this.dataSource.transaction(async (manager) => {
            // Validar compromiso de deuda existe y está pendiente
            const commitment = await manager
                .getRepository(DebtCommitment)
                .findOne({
                    where: { id: dto.debtCommitmentId },
                    relations: ['transaction'],
                });

            if (!commitment) {
                throw new NotFoundException('Compromiso de deuda no encontrado');
            }

            if (commitment.status === DebtStatus.PAID) {
                throw new BadRequestException('Este compromiso ya fue pagado');
            }

            if (commitment.status === DebtStatus.VOIDED) {
                throw new BadRequestException('Este compromiso fue anulado');
            }

            // Validar cliente existe
            const customer = await manager
                .getRepository(Customer)
                .findOne({ where: { id: dto.customerId } });
            if (!customer) {
                throw new NotFoundException('Cliente no encontrado');
            }

            // Validar monto no exceda compromiso
            if (dto.amount > commitment.amount) {
                throw new BadRequestException(
                    'El monto de pago excede el compromiso de deuda',
                );
            }

            // Generar documento
            const documentNumber = await this.generateDocumentNumber('COB', manager);

            // Crear transacción de pago
            const transaction = manager.getRepository(Transaction).create({
                documentNumber,
                type: TransactionType.CUSTOMER_PAYMENT,
                status: TransactionStatus.PAID,
                customerId: dto.customerId,
                userId: dto.userId,
                amount: dto.amount,
                paymentMethod: dto.paymentMethod,
                relatedTransactionId: commitment.transactionId,
                metadata: dto.metadata,
            });

            const savedTransaction = await manager
                .getRepository(Transaction)
                .save(transaction);

            // Actualizar compromiso como pagado
            commitment.status = DebtStatus.PAID;
            commitment.paymentTransactionId = savedTransaction.id;
            await manager.getRepository(DebtCommitment).save(commitment);

            // Crear asientos contables
            const ledgerEntries = [];

            // 1. DÉBITO: Caja/Banco (según método de pago)
            let debitAccountCode = AccountCodes.SALESPERSON_CASH;
            if (dto.paymentMethod === PaymentMethod.TRANSFER) {
                debitAccountCode = AccountCodes.BANK;
            } else if (dto.paymentMethod === PaymentMethod.CHECK) {
                debitAccountCode = AccountCodes.CHECKS_RECEIVABLE;
            }

            ledgerEntries.push(
                manager.getRepository(Ledger).create({
                    accountCode: debitAccountCode,
                    debit: dto.amount,
                    credit: 0,
                    transactionId: savedTransaction.id,
                    description: `Pago recibido ${documentNumber}`,
                }),
            );

            // 2. CRÉDITO: Cuentas por Cobrar
            ledgerEntries.push(
                manager.getRepository(Ledger).create({
                    accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
                    debit: 0,
                    credit: dto.amount,
                    transactionId: savedTransaction.id,
                    customerId: dto.customerId,
                    description: `Pago aplicado ${documentNumber}`,
                }),
            );

            await manager.getRepository(Ledger).save(ledgerEntries);

            // Actualizar saldo del cliente (reduce la deuda)
            customer.currentBalance = (customer.currentBalance ?? 0) - dto.amount;
            await manager.getRepository(Customer).save(customer);

            return savedTransaction;
        });
    }

    /**
     * Anula una transacción (VOID_ADJUSTMENT)
     */
    async voidTransaction(dto: VoidTransactionDto): Promise<Transaction> {
        return this.dataSource.transaction(async (manager) => {
            const originalTransaction = await manager
                .getRepository(Transaction)
                .findOne({
                    where: { id: dto.transactionId },
                    relations: ['debtCommitments', 'ledgerEntries', 'customer'],
                });

            if (!originalTransaction) {
                throw new NotFoundException('Transacción no encontrada');
            }

            if (originalTransaction.isVoided) {
                throw new BadRequestException('Esta transacción ya fue anulada');
            }

            // Marcar transacción como anulada
            originalTransaction.isVoided = true;
            await manager.getRepository(Transaction).save(originalTransaction);

            // Anular compromisos de deuda
            if (originalTransaction.debtCommitments) {
                for (const commitment of originalTransaction.debtCommitments) {
                    commitment.status = DebtStatus.VOIDED;
                    await manager.getRepository(DebtCommitment).save(commitment);
                }
            }

            // Crear transacción de anulación
            const documentNumber = await this.generateDocumentNumber('ANU', manager);

            const voidTransaction = manager.getRepository(Transaction).create({
                documentNumber,
                type: TransactionType.VOID_ADJUSTMENT,
                customerId: originalTransaction.customerId,
                userId: dto.userId,
                amount: originalTransaction.amount,
                relatedTransactionId: originalTransaction.id,
                metadata: { reason: dto.reason },
            });

            const savedVoidTransaction = await manager
                .getRepository(Transaction)
                .save(voidTransaction);

            // Revertir asientos contables (invertir débitos y créditos)
            if (originalTransaction.ledgerEntries) {
                const reversedEntries = [];
                for (const entry of originalTransaction.ledgerEntries) {
                    reversedEntries.push(
                        manager.getRepository(Ledger).create({
                            accountCode: entry.accountCode,
                            debit: entry.credit, // Invertir
                            credit: entry.debit, // Invertir
                            transactionId: savedVoidTransaction.id,
                            customerId: entry.customerId,
                            description: `Anulación ${originalTransaction.documentNumber}`,
                        }),
                    );
                }
                await manager.getRepository(Ledger).save(reversedEntries);
            }

            // Revertir saldo del cliente
            if (originalTransaction.customer) {
                const customer = originalTransaction.customer;
                customer.currentBalance =
                    (customer.currentBalance ?? 0) - originalTransaction.amount;
                await manager.getRepository(Customer).save(customer);
            }

            return savedVoidTransaction;
        });
    }

    /**
     * Crea una nota de crédito para una venta existente
     */
    async createCreditNote(dto: CreateCreditNoteDto): Promise<Transaction> {
        return this.dataSource.transaction(async (manager) => {
            const original = await manager
                .getRepository(Transaction)
                .findOne({ where: { id: dto.originalTransactionId }, relations: ['customer'] });
            if (!original) throw new NotFoundException('Transacción original no encontrada');
            if (original.type !== TransactionType.SALE) {
                throw new BadRequestException('Sólo se puede generar nota de crédito sobre ventas');
            }
            if (dto.amount > original.amount) {
                throw new BadRequestException('Monto de nota excede monto de la venta');
            }
            // generar documento
            const documentNumber = await this.generateDocumentNumber('NC', manager);
            const credit = manager.getRepository(Transaction).create({
                documentNumber,
                type: TransactionType.CREDIT_NOTE,
                status: TransactionStatus.PAID,
                customerId: original.customerId,
                userId: original.userId,
                amount: dto.amount,
                metadata: { reason: dto.reason },
                relatedTransactionId: original.id,
            });
            const saved = await manager.getRepository(Transaction).save(credit);
            // asientos contables: debitar ventas+IVA, acreditar cuentas por cobrar
            const net = dto.amount / (1 + VAT_RATE);
            const tax = dto.amount - net;
            const entries = [];
            entries.push(
                manager.getRepository(Ledger).create({
                    accountCode: AccountCodes.SALES,
                    debit: net,
                    credit: 0,
                    transactionId: saved.id,
                    description: `NC ${documentNumber}`,
                }),
            );
            entries.push(
                manager.getRepository(Ledger).create({
                    accountCode: AccountCodes.VAT_PAYABLE,
                    debit: tax,
                    credit: 0,
                    transactionId: saved.id,
                    description: `NC IVA ${documentNumber}`,
                }),
            );
            entries.push(
                manager.getRepository(Ledger).create({
                    accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
                    debit: 0,
                    credit: dto.amount,
                    transactionId: saved.id,
                    customerId: original.customerId,
                    description: `NC aplicado ${documentNumber}`,
                }),
            );
            await manager.getRepository(Ledger).save(entries);
            // ajustar saldo cliente
            const cust = original.customer;
            cust.currentBalance = (cust.currentBalance ?? 0) - dto.amount;
            await manager.getRepository(Customer).save(cust);
            return saved;
        });
    }

    /**
     * Obtiene el estado de cuenta de un cliente (reconstruido desde Ledger)
     */
    async getCustomerStatement(customerId: string): Promise<{
        customer: Customer;
        balance: number;
        movements: Array<{
            date: Date;
            documentNumber: string;
            type: TransactionType;
            debit: number;
            credit: number;
            balance: number;
        }>;
    }> {
        const customer = await this.customerRepo.findOne({
            where: { id: customerId },
        });

        if (!customer) {
            throw new NotFoundException('Cliente no encontrado');
        }

        // Obtener movimientos de cuenta corriente (1.1.01)
        const ledgerEntries = await this.ledgerRepo.find({
            where: {
                accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
                customerId,
            },
            relations: ['transaction'],
            order: { createdAt: 'ASC' },
        });

        let runningBalance = 0;
        const movements = ledgerEntries.map((entry) => {
            runningBalance += entry.debit - entry.credit;
            return {
                date: entry.createdAt,
                documentNumber: entry.transaction.documentNumber,
                type: entry.transaction.type,
                debit: entry.debit,
                credit: entry.credit,
                balance: runningBalance,
            };
        });

        return {
            customer,
            balance: runningBalance,
            movements,
        };
    }

    /**
     * Lista todas las transacciones
     */
    async findAll(): Promise<Transaction[]> {
        return await this.transactionRepo.find({
            relations: ['customer', 'user'],
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Lista transacciones filtradas por tipo
     */
    async findByType(type: TransactionType): Promise<Transaction[]> {
        return await this.transactionRepo.find({
            where: { type },
            relations: ['customer', 'user'],
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Obtiene una transacción específica con todas sus relaciones
     */
    async findOne(id: string): Promise<Transaction> {
        const transaction = await this.transactionRepo.findOne({
            where: { id },
            relations: ['customer', 'user', 'debtCommitments', 'ledgerEntries'],
        });

        if (!transaction) {
            throw new NotFoundException('Transacción no encontrada');
        }

        // Enrich metadata.items with product unit information when available
        if (transaction.metadata?.items && Array.isArray(transaction.metadata.items)) {
            for (const item of transaction.metadata.items) {
                try {
                    if (item.productId) {
                        const prod = await this.productRepo.findOne({ where: { id: item.productId }, relations: ['unit'] });
                        if (prod) {
                            (item as any).unit = {
                                id: prod.unit?.id,
                                name: prod.unit?.name,
                                symbol: prod.unit?.symbol,
                            };
                        } else {
                            (item as any).unit = null;
                        }
                    }
                } catch (err) {
                    // Non-fatal: keep item as-is if product lookup fails
                    (item as any).unit = null;
                }
            }
        }

        return transaction;
    }

    /**
     * Obtiene compromisos de deuda pendientes de un cliente
     */
    async getPendingDebts(customerId: string): Promise<DebtCommitment[]> {
        return await this.debtRepo.find({
            where: {
                status: DebtStatus.PENDING,
            },
            relations: ['transaction', 'transaction.customer'],
            order: { dueDate: 'ASC' },
        });
    }

    /**
     * Resumen de deudas pendientes por cliente (para dashboard).
     */
    async getPendingPaymentsSummary(): Promise<
        Array<{ customerId: string; customerName: string; totalPending: number; nextDue: Date }>
    > {
        const rows = await this.debtRepo
            .createQueryBuilder('d')
            .select('d.customerId', 'customerId')
            .addSelect('c.name', 'customerName')
            .addSelect('SUM(d.amount)', 'totalPending')
            .addSelect('MIN(d.dueDate)', 'nextDue')
            .innerJoin('d.transaction', 't')
            .innerJoin('t.customer', 'c')
            .where('d.status = :status', { status: DebtStatus.PENDING })
            .groupBy('d.customerId')
            .addGroupBy('c.name')
            .getRawMany();

        return rows.map((r) => ({
            customerId: r.customerId,
            customerName: r.customerName,
            totalPending: parseFloat(r.totalPending),
            nextDue: new Date(r.nextDue),
        }));
    }

    /**
     * Aggregate sales totals per day (simple report).
     */
    async getSalesSummary(byDate: Date): Promise<{ date: string; total: number }[]> {
        const qb = this.transactionRepo.createQueryBuilder('t');
        qb.select("DATE(t.createdAt)", 'date')
            .addSelect('SUM(t.amount)', 'total')
            .where('t.type = :type', { type: TransactionType.SALE })
            .andWhere('t.createdAt >= :start', { start: byDate.toISOString() })
            .groupBy("DATE(t.createdAt)");
        const rows = await qb.getRawMany();
        return rows.map((r) => ({ date: r.date, total: parseFloat(r.total) }));
    }

    /**
     * Obtiene movimientos de caja de vendedores (CASH transactions)
     */
    async getSalespersonCash(): Promise<
        Array<{
            id: string;
            vendor: string;
            amount: number;
            date: string;
            status: string;
        }>
    > {
        const transactions = await this.transactionRepo.find({
            where: [
                { type: TransactionType.SALE, status: TransactionStatus.PAID },
                { type: TransactionType.CUSTOMER_PAYMENT },
                { type: TransactionType.CASH_SETTLEMENT },
            ],
            relations: ['user', 'user.person'],
            order: { createdAt: 'DESC' },
        });

        return transactions.map((t) => {
            const personName = t.user?.person
                ? `${t.user.person.firstName} ${t.user.person.lastName || ''}`
                : t.user?.userName || 'Unknown';

            return {
                id: t.id,
                vendor: personName.trim(),
                amount: t.amount,
                date: new Date(t.createdAt).toISOString().split('T')[0],
                status: t.status,
            };
        });
    }
}
