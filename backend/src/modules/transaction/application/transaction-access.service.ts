import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { UserRole } from '@modules/user/domain/user.entity';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { TransactionType } from '@shared/enums/transaction.enums';

/**
 * Ownership rules shared by the transaction controllers.
 * SELLER may act only on records they created or customers assigned to them;
 * ADMIN is unrestricted. A record outside the scope is reported as not found.
 */
@Injectable()
export class TransactionAccessService {
    constructor(private readonly dataSource: DataSource) {}

    /** SELLER may act only on sale orders they created; ADMIN unrestricted. */
    async assertCanManageSaleOrder(saleOrderId: string, user: AuthContext): Promise<void> {
        if (user.role === UserRole.ADMIN) return;
        const order = await this.dataSource.getRepository(Transaction).findOne({
            where: { id: saleOrderId, type: TransactionType.SALE_ORDER },
        });
        if (!order || order.userId !== user.userId) {
            throw new NotFoundException('Nota de venta no encontrada');
        }
    }

    /**
     * GET /transactions/customer/:customerId/statement
     * Obtiene el estado de cuenta de un cliente
     */
    /** SELLER may only collect debts whose customer is assigned to them. */
    async assertDebtAccess(debtCommitmentId: string, user: AuthContext): Promise<void> {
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
    async assertCustomerAccess(customerId: string, user: AuthContext): Promise<void> {
        if (user.role === UserRole.ADMIN) return;
        const customer = await this.dataSource.getRepository(Customer).findOne({
            where: { id: customerId },
            relations: ['assignedSeller', 'assignedSeller.user'],
        });
        if (!customer || customer.assignedSeller?.user?.id !== user.userId) {
            throw new NotFoundException('Cliente no encontrado');
        }
    }
}
