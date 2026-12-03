import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { VAT_RATE } from '@shared/constants/account-codes';

export const LIST_DEFAULT_LIMIT = 25;
export const LIST_MAX_LIMIT = 100;

export interface ListTransactionsParams {
  type: TransactionType;
  /** Si viene, solo las transacciones de ese usuario (vendedor). */
  userId?: string;
  page?: number;
  limit?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  /** Búsqueda global, sin distinguir mayúsculas. */
  search?: string;
  /** Filtros por columna, formato "columna-valor,columna2-valor2" con los valores codificados. */
  filters?: string;
  /** Solo transacciones creadas desde esta fecha (incluida). */
  from?: Date;
  /** Solo transacciones creadas hasta esta fecha (incluida). */
  to?: Date;
  /** La búsqueda global también mira el folio de factura (ventas). */
  searchInvoiceFolio?: boolean;
}

export interface TransactionsPage {
  items: Transaction[];
  total: number;
  page: number;
  limit: number;
}

/** Etiquetas de estado que ve el usuario; el filtro por estado acepta el código o la etiqueta. */
const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Pendiente',
  CONFIRMED: 'Procesada',
  PENDING: 'Pendiente',
  PAID: 'Pagada',
  VOIDED: 'Anulada',
  ARCHIVED: 'Archivada',
};

const CUSTOMER_NAME = `COALESCE(NULLIF("customerPerson"."businessName", ''), NULLIF(TRIM(CONCAT_WS(' ', "customerPerson"."firstName", "customerPerson"."lastName")), ''), "customerPerson"."firstName")`;
const SELLER_NAME = `COALESCE(NULLIF("userPerson"."businessName", ''), NULLIF(TRIM(CONCAT_WS(' ', "userPerson"."firstName", "userPerson"."lastName")), ''), "user"."userName")`;
const ITEMS = `(CASE WHEN json_typeof("t"."metadata"->'items') = 'array' THEN "t"."metadata"->'items' ELSE '[]'::json END)`;
const ITEMS_COUNT = `json_array_length(${ITEMS})`;
const ITEMS_TOTAL = `(SELECT COALESCE(SUM(COALESCE(NULLIF(i->>'total', '')::numeric, 0)), 0) FROM json_array_elements(${ITEMS}) i)`;
const NET_AMOUNT = `COALESCE(NULLIF("t"."metadata"->>'netAmount', '')::numeric, CASE WHEN ${ITEMS_COUNT} > 0 THEN ${ITEMS_TOTAL} ELSE ROUND("t"."amount" / ${1 + VAT_RATE}) END)`;
const TAX_AMOUNT = `COALESCE(NULLIF("t"."metadata"->>'taxAmount', '')::numeric, "t"."amount" - ${NET_AMOUNT})`;

/** Columnas por las que se puede filtrar y ordenar, con la expresión SQL de cada una. */
const COLUMNS: Record<string, { sql: string; numeric?: boolean }> = {
  id: { sql: `"t"."id"::text` },
  documentNumber: { sql: `"t"."documentNumber"` },
  invoiceFolio: { sql: `"t"."invoiceFolio"` },
  amount: { sql: `"t"."amount"`, numeric: true },
  netAmount: { sql: NET_AMOUNT, numeric: true },
  taxAmount: { sql: TAX_AMOUNT, numeric: true },
  itemsCount: { sql: ITEMS_COUNT, numeric: true },
  customerName: { sql: CUSTOMER_NAME },
  sellerName: { sql: SELLER_NAME },
  createdAt: { sql: `"t"."createdAt"` },
  status: { sql: `"t"."status"::text` },
  paymentMethod: { sql: `COALESCE("t"."paymentMethod"::text, "t"."metadata"->>'bank', 'N/A')` },
};

/** Escapa % _ \ para usar el texto del usuario dentro de un LIKE. */
const likeValue = (text: string): string => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export function parseFilters(filtersParam?: string): Record<string, string> {
  const filters: Record<string, string> = {};
  if (!filtersParam) return filters;
  for (const pair of filtersParam.split(',').filter(Boolean)) {
    const idx = pair.indexOf('-');
    if (idx > -1) {
      let value = pair.substring(idx + 1);
      try {
        value = decodeURIComponent(value);
      } catch {
        // un valor mal codificado se usa tal cual en vez de fallar la consulta
      }
      filters[pair.substring(0, idx)] = value;
    }
  }
  return filters;
}

/**
 * Use Case: listar transacciones de un tipo con búsqueda, filtros por columna, orden y paginación,
 * todo en SQL. Antes se cargaba el tipo completo con sus joins y se filtraba en memoria.
 */
@Injectable()
export class ListTransactionsPageService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async execute(params: ListTransactionsParams): Promise<TransactionsPage> {
    const limit = Math.min(LIST_MAX_LIMIT, Math.max(1, params.limit || LIST_DEFAULT_LIMIT));
    const page = Math.max(1, params.page || 1);
    const direction = params.sortOrder === 'desc' ? 'DESC' : 'ASC';

    const qb = this.transactionRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.customer', 'customer')
      .leftJoinAndSelect('customer.person', 'customerPerson')
      .leftJoinAndSelect('t.user', 'user')
      .leftJoinAndSelect('user.person', 'userPerson')
      .where('t.type = :type', { type: params.type });

    if (params.userId) qb.andWhere('t.userId = :userId', { userId: params.userId });
    if (params.from) qb.andWhere('t.createdAt >= :from', { from: params.from });
    if (params.to) qb.andWhere('t.createdAt <= :to', { to: params.to });
    this.applyFilters(qb, params);
    this.applySearch(qb, params);

    const total = await qb.getCount();

    const column = params.sortField ? COLUMNS[params.sortField] : undefined;
    if (column) {
      // Texto o número que falta va al final al subir y al comienzo al bajar, como en la versión en memoria.
      qb.orderBy(`(${column.sql})`, direction);
      qb.addOrderBy('t.createdAt', 'DESC');
    } else {
      qb.orderBy('t.createdAt', 'DESC');
    }
    qb.addOrderBy('t.id', 'ASC');

    // Todas las uniones son de uno a uno, así que offset/limit es seguro (y evita la subconsulta de take/skip).
    const items = await qb.offset((page - 1) * limit).limit(limit).getMany();
    return { items, total, page, limit };
  }

  private applyFilters(qb: SelectQueryBuilder<Transaction>, params: ListTransactionsParams): void {
    const filters = parseFilters(params.filters);
    let i = 0;
    for (const [col, raw] of Object.entries(filters)) {
      const key = `f${i++}`;
      if (col === 'status') {
        const codes = Object.entries(STATUS_LABELS)
          .filter(([, label]) => label.toLowerCase().includes(raw.toLowerCase()))
          .map(([code]) => code);
        qb.andWhere(
          `(LOWER("t"."status"::text) LIKE :${key} ESCAPE '\\'${codes.length ? ` OR "t"."status"::text IN (:...${key}codes)` : ''})`,
          { [key]: likeValue(raw.toLowerCase()), [`${key}codes`]: codes },
        );
        continue;
      }
      const column = COLUMNS[col];
      if (!column) {
        // Una columna que no existe no coincide con nada, igual que antes.
        qb.andWhere('1 = 0');
        continue;
      }
      qb.andWhere(`LOWER((${column.sql})::text) LIKE :${key} ESCAPE '\\'`, { [key]: likeValue(raw.toLowerCase()) });
    }
  }

  private applySearch(qb: SelectQueryBuilder<Transaction>, params: ListTransactionsParams): void {
    const text = params.search ? String(params.search).trim().toLowerCase() : '';
    if (!text) return;
    const fields = [COLUMNS.documentNumber.sql, CUSTOMER_NAME, SELLER_NAME, `"t"."metadata"->>'notes'`];
    if (params.searchInvoiceFolio) fields.splice(1, 0, COLUMNS.invoiceFolio.sql);
    qb.andWhere(`(${fields.map((f) => `LOWER((${f})::text) LIKE :search ESCAPE '\\'`).join(' OR ')})`, { search: likeValue(text) });
  }
}

/** Fila de listado: calcula neto, IVA, cantidad de ítems y nombres a partir de una transacción ya cargada. */
export function toListRecord(t: Transaction) {
  const items = t.metadata?.items ?? [];
  const itemsCount = items.length;
  const netAmount =
    t.metadata?.netAmount ??
    (itemsCount > 0 ? items.reduce((s, it) => s + (it.total ?? 0), 0) : Math.round(t.amount / (1 + VAT_RATE)));
  const taxAmount = t.metadata?.taxAmount ?? t.amount - netAmount;
  const customerPerson = t.customer?.person;
  const customerName =
    customerPerson?.businessName ?? `${customerPerson?.firstName ?? ''} ${customerPerson?.lastName ?? ''}`.trim();
  const sellerPerson = t.user?.person;
  const sellerName =
    (sellerPerson?.businessName ?? `${sellerPerson?.firstName ?? ''} ${sellerPerson?.lastName ?? ''}`.trim()) ||
    t.user?.userName ||
    null;

  return {
    id: t.id,
    documentNumber: t.documentNumber,
    invoiceFolio: t.invoiceFolio,
    amount: t.amount,
    netAmount,
    taxAmount,
    itemsCount,
    customerName: customerName || customerPerson?.firstName || null,
    sellerName,
    seller: { id: t.user?.id, userName: t.user?.userName, person: t.user?.person },
    customer: t.customer,
    createdAt: t.createdAt,
    metadata: t.metadata,
    status: t.status,
    __original: t, // referencia a la transacción, para buscar la nota de venta o la factura relacionada
  };
}
