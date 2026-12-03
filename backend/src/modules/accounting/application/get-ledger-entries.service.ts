import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ledger } from '../../transaction/domain/ledger.entity';
import { Account } from '../domain/account.entity';

export const LEDGER_DEFAULT_LIMIT = 25;
export const LEDGER_MAX_LIMIT = 200;

interface LedgerEntryWithBalance {
  id: string;
  accountCode: string;
  accountName: string | null;
  description: string | null;
  debit: number;
  credit: number;
  transactionId: string | null;
  customerId: string | null;
  createdAt: Date;
  /** Saldo acumulado desde el primer movimiento del filtro, no solo de la página. */
  runningBalance: number;
}

interface LedgerEntriesResult {
  entries: LedgerEntryWithBalance[];
  /** Totales de TODO el filtro, no solo de la página. */
  totals: {
    totalDebit: number;
    totalCredit: number;
  };
  /** Movimientos devueltos en esta página. */
  count: number;
  /** Movimientos que cumplen el filtro. */
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * GetLedgerEntriesService
 *
 * Use case: Retrieve ledger entries with optional filtering by account code and date range.
 * El saldo acumulado y los totales se calculan en SQL sobre todo el filtro y recién después se
 * pagina, así que cada página trae el saldo correcto sin cargar el libro completo en memoria.
 * All dates are handled in Santiago, Chile timezone.
 */
@Injectable()
export class GetLedgerEntriesService {
  constructor(
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
  ) {}

  async execute(
    accountCode?: string,
    fromDate?: Date,
    toDate?: Date,
    page = 1,
    limit = LEDGER_DEFAULT_LIMIT,
  ): Promise<LedgerEntriesResult> {
    const safeLimit = Math.min(Math.max(Math.floor(Number(limit)) || LEDGER_DEFAULT_LIMIT, 1), LEDGER_MAX_LIMIT);
    const safePage = Math.max(Math.floor(Number(page)) || 1, 1);

    const conditions: string[] = [];
    const params: unknown[] = [];
    if (accountCode) {
      params.push(accountCode);
      conditions.push(`"accountCode" = $${params.length}`);
    }
    if (fromDate) {
      params.push(fromDate);
      conditions.push(`"createdAt" >= $${params.length}`);
    }
    if (toDate) {
      params.push(toDate);
      conditions.push(`"createdAt" <= $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [totalsRow] = await this.ledgerRepo.query(
      `SELECT COUNT(*)::int AS total, COALESCE(SUM("debit"), 0) AS debit, COALESCE(SUM("credit"), 0) AS credit FROM "ledger" ${where}`,
      params,
    );

    const rows: Array<Record<string, unknown>> = await this.ledgerRepo.query(
      `SELECT * FROM (
         SELECT "id", "accountCode", "description", "debit", "credit", "transactionId", "customerId", "createdAt",
                SUM("debit" - "credit") OVER (ORDER BY "createdAt", "id" ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS "runningBalance"
         FROM "ledger" ${where}
       ) t
       ORDER BY "createdAt", "id"
       LIMIT ${safeLimit} OFFSET ${(safePage - 1) * safeLimit}`,
      params,
    );

    const accounts = await this.accountRepo.find({ select: ['code', 'name'] });
    const names = new Map(accounts.map((a) => [a.code, a.name]));

    const entries = rows.map((r) => ({
      id: r.id as string,
      accountCode: r.accountCode as string,
      accountName: names.get(r.accountCode as string) ?? null,
      description: (r.description as string | null) ?? null,
      debit: Number(r.debit),
      credit: Number(r.credit),
      transactionId: (r.transactionId as string | null) ?? null,
      customerId: (r.customerId as string | null) ?? null,
      createdAt: r.createdAt as Date,
      runningBalance: Number(r.runningBalance),
    }));

    const total = Number(totalsRow.total);
    return {
      entries,
      totals: { totalDebit: Number(totalsRow.debit), totalCredit: Number(totalsRow.credit) },
      count: entries.length,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    };
  }
}
