import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { AccountCodes } from '@shared/constants/account-codes';

export const STATEMENT_DEFAULT_LIMIT = 50;
export const STATEMENT_MAX_LIMIT = 500;

/**
 * Use Case: Get customer statement/account statement
 * Devuelve los movimientos de cuenta corriente del cliente con su saldo corrido. El saldo corrido
 * y el saldo final se calculan en SQL sobre todos los movimientos y recién después se pagina:
 * cada página trae el saldo correcto sin cargar el historial completo en memoria.
 */
@Injectable()
export class GetCustomerStatementService {
  constructor(
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async execute(customerId: string, page = 1, limit = STATEMENT_DEFAULT_LIMIT) {
    const customer = await this.customerRepo.findOne({ where: { id: customerId } });

    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const safeLimit = Math.min(Math.max(Math.floor(Number(limit)) || STATEMENT_DEFAULT_LIMIT, 1), STATEMENT_MAX_LIMIT);
    const safePage = Math.max(Math.floor(Number(page)) || 1, 1);

    const [totals] = await this.ledgerRepo.query(
      `SELECT COUNT(*)::int AS total, COALESCE(SUM("debit" - "credit"), 0) AS balance
       FROM "ledger" WHERE "accountCode" = $1 AND "customerId" = $2`,
      [AccountCodes.ACCOUNTS_RECEIVABLE, customerId],
    );

    const rows: Array<Record<string, unknown>> = await this.ledgerRepo.query(
      `SELECT t."createdAt", t."debit", t."credit", t."balance", tx."documentNumber", tx."type"
       FROM (
         SELECT "id", "transactionId", "createdAt", "debit", "credit",
                SUM("debit" - "credit") OVER (ORDER BY "createdAt", "id" ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS "balance"
         FROM "ledger" WHERE "accountCode" = $1 AND "customerId" = $2
       ) t
       LEFT JOIN "transactions" tx ON tx."id" = t."transactionId"
       ORDER BY t."createdAt", t."id"
       LIMIT ${safeLimit} OFFSET ${(safePage - 1) * safeLimit}`,
      [AccountCodes.ACCOUNTS_RECEIVABLE, customerId],
    );

    const movements = rows.map((r) => ({
      date: r.createdAt as Date,
      // Los asientos de cuenta corriente siempre nacen de una transacción; el respaldo cubre solo datos antiguos.
      documentNumber: (r.documentNumber as string | null) ?? '',
      type: (r.type as string | null) ?? undefined,
      debit: Number(r.debit),
      credit: Number(r.credit),
      balance: Number(r.balance),
    }));

    const total = Number(totals.total);
    return {
      customer,
      balance: Number(totals.balance),
      movements,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    };
  }
}
