import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { DebtCommitment } from '../../transaction/domain/debt-commitment.entity';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { DebtStatus, TransactionType } from '@shared/enums/transaction.enums';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const RECENT_LIMIT = 5;
const ACTIVITY_TYPES = [
  TransactionType.SALE,
  TransactionType.CUSTOMER_PAYMENT,
  TransactionType.CREDIT_NOTE,
];

export interface CustomerPendingCommitment {
  id: string;
  documentNumber: string | null;
  saleFolio: string | null;
  amount: number;
  dueDate: string | null;
  daysOverdue: number;
}

export interface CustomerRecentTransaction {
  id: string;
  type: TransactionType;
  documentNumber: string;
  amount: number;
  date: string;
  status: string;
}

export interface CustomerSummary {
  creditLimit: number;
  currentBalance: number;
  availableCredit: number;
  overdueAmount: number;
  overdueCount: number;
  oldestDaysOverdue: number;
  pendingCommitments: CustomerPendingCommitment[];
  recentTransactions: CustomerRecentTransaction[];
}

/** Startup-of-day in UTC, so a commitment due "today" is not overdue. */
const startOfTodayUtc = (): number => {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
};

/**
 * Use Case: collections summary for one customer.
 * Everything the customer detail needs to decide on credit or chase a payment,
 * in a single call.
 */
@Injectable()
export class GetCustomerSummaryService {
  constructor(
    @InjectRepository(Customer) private readonly customerRepo: Repository<Customer>,
    @InjectRepository(DebtCommitment) private readonly debtRepo: Repository<DebtCommitment>,
    @InjectRepository(Transaction) private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(customerId: string): Promise<CustomerSummary> {
    const customer = await this.customerRepo.findOne({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    const [debts, recent] = await Promise.all([
      this.debtRepo
        .createQueryBuilder('dc')
        .innerJoinAndSelect('dc.transaction', 'tx')
        .where('tx.customerId = :customerId', { customerId })
        .andWhere('dc.status = :status', { status: DebtStatus.PENDING })
        .orderBy('dc.dueDate', 'ASC')
        .getMany(),
      this.transactionRepo.find({
        where: { customerId, type: In(ACTIVITY_TYPES) },
        order: { createdAt: 'DESC' },
        take: RECENT_LIMIT,
      }),
    ]);

    const today = startOfTodayUtc();
    const pendingCommitments = debts.map((dc): CustomerPendingCommitment => {
      const due = dc.dueDate ? new Date(dc.dueDate) : null;
      const daysOverdue = due
        ? Math.max(0, Math.floor((today - Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate())) / MS_PER_DAY))
        : 0;
      return {
        id: dc.id,
        documentNumber: dc.documentNumber ?? null,
        saleFolio: dc.transaction?.documentNumber ?? null,
        amount: Number(dc.amount) || 0,
        dueDate: due ? due.toISOString().split('T')[0] : null,
        daysOverdue,
      };
    });

    const overdue = pendingCommitments.filter((c) => c.daysOverdue > 0);
    const creditLimit = Number(customer.creditLimit) || 0;
    const currentBalance = Number(customer.currentBalance) || 0;

    return {
      creditLimit,
      currentBalance,
      availableCredit: creditLimit - currentBalance,
      overdueAmount: overdue.reduce((sum, c) => sum + c.amount, 0),
      overdueCount: overdue.length,
      oldestDaysOverdue: overdue.reduce((max, c) => Math.max(max, c.daysOverdue), 0),
      pendingCommitments,
      recentTransactions: recent.map((t) => ({
        id: t.id,
        type: t.type,
        documentNumber: t.documentNumber,
        amount: Number(t.amount) || 0,
        date: new Date(t.createdAt).toISOString(),
        status: t.status,
      })),
    };
  }
}
