import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { DebtStatus } from '@shared/enums/transaction.enums';

export const PENDING_DEFAULT_LIMIT = 25;
export const PENDING_MAX_LIMIT = 100;

const CUSTOMER_NAME = `COALESCE(NULLIF("person"."businessName", ''), NULLIF(TRIM(CONCAT_WS(' ', "person"."firstName", "person"."lastName")), ''), 'Unknown')`;
const SELLER_NAME = `COALESCE(NULLIF("sellerPerson"."businessName", ''), NULLIF(TRIM(CONCAT_WS(' ', "sellerPerson"."firstName", "sellerPerson"."lastName")), ''), 'Sin vendedor')`;

/** Columnas de la tabla de cuentas por cobrar por las que se puede ordenar, con su expresión SQL. */
const SORTABLE: Record<string, string> = {
  documentNumber: `"dc"."documentNumber"`,
  saleFolio: `COALESCE("transaction"."invoiceFolio", "transaction"."documentNumber")`,
  customerName: CUSTOMER_NAME,
  sellerName: SELLER_NAME,
  totalPending: `"dc"."amount"`,
  nextDue: `"dc"."dueDate"`,
  status: `"dc"."status"::text`,
};

export interface PendingPaymentsPageParams {
  userId?: string;
  page?: number;
  limit?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Use Case: Get pending payments summary
 * Responsible for generating a summary of all pending payments by customer
 */
@Injectable()
export class GetPendingPaymentsSummaryService {
  private readonly logger = new Logger('GetPendingPaymentsSummaryService');

  constructor(
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
  ) {}

  private baseQuery(userId?: string): SelectQueryBuilder<DebtCommitment> {
    // Use eager loading from Transaction -> Customer -> Person -> User (seller)
    const query = this.debtRepo.createQueryBuilder('dc')
      .leftJoinAndSelect('dc.transaction', 'transaction')
      .leftJoinAndSelect('transaction.customer', 'customer')
      .leftJoinAndSelect('customer.person', 'person')
      .leftJoinAndSelect('transaction.user', 'seller')
      .leftJoinAndSelect('seller.person', 'sellerPerson')
      .where('dc.status = :status', { status: DebtStatus.PENDING });

    // Filter by userId if provided (only show debts for this seller's sales)
    if (userId) query.andWhere('transaction.userId = :userId', { userId });
    return query;
  }

  /** Todos los compromisos pendientes, sin paginar: lo usan los reportes, que necesitan el conjunto completo. */
  async execute(userId?: string) {
    const debtCommitments = await this.baseQuery(userId).orderBy('dc.createdAt', 'DESC').getMany();
    this.logger.log(`[execute] Found ${debtCommitments.length} debt commitments`);
    return debtCommitments.map((dc) => this.toRow(dc));
  }

  /**
   * Una página de compromisos pendientes, con el total de filas y el monto pendiente de todas las
   * páginas. Las uniones son de uno a uno, así que offset/limit es seguro.
   */
  async executePage(params: PendingPaymentsPageParams) {
    const limit = Math.min(PENDING_MAX_LIMIT, Math.max(1, params.limit || PENDING_DEFAULT_LIMIT));
    const page = Math.max(1, params.page || 1);

    const query = this.baseQuery(params.userId);
    const total = await query.getCount();
    const { sum } = (await query.clone().select('COALESCE(SUM(dc.amount), 0)', 'sum').getRawOne()) ?? { sum: 0 };

    const column = params.sortField ? SORTABLE[params.sortField] : undefined;
    if (column) query.orderBy(`(${column})`, params.sortOrder === 'desc' ? 'DESC' : 'ASC').addOrderBy('dc.createdAt', 'DESC');
    else query.orderBy('dc.createdAt', 'DESC');
    query.addOrderBy('dc.id', 'ASC');

    const rows = await query.offset((page - 1) * limit).limit(limit).getMany();
    return { data: rows.map((dc) => this.toRow(dc)), total, totalPending: Number(sum), page, limit };
  }

  // Return one row per debt commitment (not grouped)
  private toRow(dc: DebtCommitment) {
    const customerId = dc.transaction?.customer?.id || 'unknown';
    const customerPerson = (dc.transaction as any)?.customer?.person;
    const customerName =
      (customerPerson?.businessName || `${customerPerson?.firstName || ''} ${customerPerson?.lastName || ''}`.trim()) ||
      'Unknown';

    const sellerPerson = (dc.transaction as any)?.user?.person;
    const sellerName =
      (sellerPerson?.businessName ||
        `${sellerPerson?.firstName || ''} ${sellerPerson?.lastName || ''}`.trim()) ||
      'Sin vendedor';

    const invoiceFolio = (dc.transaction as any)?.invoiceFolio || null;
    const documentNumber = (dc.transaction as any)?.documentNumber || null;

    return {
      id: dc.id, // Use debt commitment ID as row ID
      customerId,
      customerName,
      sellerName,
      saleFolio: invoiceFolio || documentNumber,
      totalPending: dc.amount || 0,
      nextDue: dc.dueDate ? new Date(dc.dueDate).toISOString().split('T')[0] : undefined,
      status: dc.status,
      debtCommitmentId: dc.id, // Include for reference
      documentNumber: dc.documentNumber, // Add the new field
    };
  }
}
