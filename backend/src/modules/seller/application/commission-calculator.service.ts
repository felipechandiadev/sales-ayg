import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Seller, CommissionType, CommissionHistoryEntry } from '../domain/seller.entity';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { VAT_RATE } from '@shared/constants/account-codes';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { DateTime } from 'luxon';

export interface CommissionPeriod {
  start: Date;
  end: Date;
}

export interface CommissionResult {
  type: CommissionType;
  percentage: number;
  /** Ventas confirmadas del período, con IVA (lo que ve el vendedor como "ventas del mes"). */
  grossSales: number;
  salesCount: number;
  /** Cobros del período, con IVA, de cualquier medio de pago. */
  grossCollected: number;
  netSales: number;
  /** Notas de crédito emitidas en el período sobre ventas del vendedor, sin IVA. */
  creditNotesNet: number;
  netCollected: number;
  /** Monto sobre el que se aplica el porcentaje (puede ser negativo si hay más notas de crédito que ventas). */
  base: number;
  /** Comisión en pesos enteros; nunca negativa. */
  amount: number;
}

/** Monto sin IVA de un documento: el neto declarado en metadata o, si no hay, el bruto dividido por 1 + IVA. */
export function netOf(amount: number, metadata?: { netAmount?: number } | null): number {
  const declared = metadata?.netAmount;
  if (typeof declared === 'number' && Number.isFinite(declared)) return declared;
  return Math.round(Number(amount) / (1 + VAT_RATE));
}

/**
 * Regla de comisión (única para todo el sistema):
 * - SALES: neto de ventas menos neto de notas de crédito del período.
 * - COLLECTION: neto de lo cobrado en el período.
 * La comisión nunca es negativa; si el período cierra con más notas de crédito que ventas, la base queda negativa
 * a la vista y la comisión en 0.
 */
export function computeCommission(input: {
  type: CommissionType;
  percentage: number;
  netSales: number;
  creditNotesNet: number;
  netCollected: number;
}): { base: number; amount: number } {
  const base =
    input.type === CommissionType.COLLECTION ? input.netCollected : input.netSales - input.creditNotesNet;
  const amount = Math.max(0, Math.round((base * input.percentage) / 100));
  return { base, amount };
}

/** ¿Ya hubo un cambio de tipo de comisión en el mismo mes calendario (hora de Santiago) que `now`? */
export function hasTypeChangeInMonth(
  history: CommissionHistoryEntry[] | undefined,
  now: DateTime = DateTimeUtil.now(),
): boolean {
  return (history ?? []).some((entry) => {
    if (!entry.oldCommissionType || !entry.newCommissionType) return false;
    if (entry.oldCommissionType === entry.newCommissionType) return false;
    const date = DateTime.fromISO(entry.date, { zone: DateTimeUtil.TIMEZONE });
    return date.isValid && date.year === now.year && date.month === now.month;
  });
}

/** Mes calendario de Santiago que contiene a `reference`. */
export function monthPeriod(reference: DateTime = DateTimeUtil.now()): CommissionPeriod {
  return {
    start: reference.startOf('month').toJSDate(),
    end: reference.endOf('month').toJSDate(),
  };
}

/**
 * CommissionCalculatorService
 *
 * Único lugar donde se calcula la comisión de un vendedor. Lo usan la lista y el detalle de vendedores,
 * la app del vendedor (GET /sellers/me) y el reporte de analítica, para que todos muestren la misma cifra.
 *
 * Por ahora usa el porcentaje vigente del vendedor para todo el período. El porcentaje por fecha
 * del documento llega con el historial auditable de cambios.
 */
@Injectable()
export class CommissionCalculatorService {
  constructor(private readonly dataSource: DataSource) {}

  /** Comisión de cada vendedor (por id de usuario) en el período. Sin `userIds`, todos los vendedores. */
  async calculate(period: CommissionPeriod, userIds?: string[]): Promise<Map<string, CommissionResult>> {
    const sellersQb = this.dataSource
      .getRepository(Seller)
      .createQueryBuilder('seller')
      .leftJoinAndSelect('seller.user', 'user');
    if (userIds) {
      if (userIds.length === 0) return new Map();
      sellersQb.where('user.id IN (:...userIds)', { userIds });
    }
    const sellers = await sellersQb.getMany();

    const acc = new Map<string, { sales: number; count: number; collected: number; netSales: number; credit: number; netCollected: number }>();
    for (const seller of sellers) {
      acc.set(seller.user.id, { sales: 0, count: 0, collected: 0, netSales: 0, credit: 0, netCollected: 0 });
    }
    if (sellers.length === 0) return new Map();

    const rows = await this.dataSource
      .getRepository(Transaction)
      .createQueryBuilder('t')
      .leftJoin('t.relatedTransaction', 'rel')
      .select('t.userId', 'userId')
      .addSelect('t.type', 'type')
      .addSelect('t.amount', 'amount')
      .addSelect('t.metadata', 'metadata')
      .where('t.userId IN (:...ids)', { ids: [...acc.keys()] })
      .andWhere('t.isVoided = false')
      .andWhere('t.type IN (:...types)', {
        types: [TransactionType.SALE, TransactionType.CUSTOMER_PAYMENT, TransactionType.CREDIT_NOTE],
      })
      .andWhere('t.createdAt BETWEEN :start AND :end', { start: period.start, end: period.end })
      // Una nota de crédito sobre una venta anulada no cuenta: la venta tampoco entró.
      .andWhere('(t.type <> :creditNote OR rel.isVoided = false)', { creditNote: TransactionType.CREDIT_NOTE })
      .getRawMany<{ userId: string; type: TransactionType; amount: number | string; metadata: { netAmount?: number } | null }>();

    for (const row of rows) {
      const a = acc.get(row.userId);
      if (!a) continue;
      const amount = Number(row.amount) || 0;
      const net = netOf(amount, row.metadata);
      if (row.type === TransactionType.SALE) {
        a.sales += amount;
        a.netSales += net;
        a.count += 1;
      } else if (row.type === TransactionType.CUSTOMER_PAYMENT) {
        a.collected += amount;
        a.netCollected += net;
      } else if (row.type === TransactionType.CREDIT_NOTE) {
        a.credit += net;
      }
    }

    const result = new Map<string, CommissionResult>();
    for (const seller of sellers) {
      const a = acc.get(seller.user.id)!;
      const type = seller.commissionType || CommissionType.SALES;
      const percentage = Number(seller.commissionPercentage) || 0;
      const { base, amount } = computeCommission({
        type,
        percentage,
        netSales: a.netSales,
        creditNotesNet: a.credit,
        netCollected: a.netCollected,
      });
      result.set(seller.user.id, {
        type,
        percentage,
        grossSales: a.sales,
        salesCount: a.count,
        grossCollected: a.collected,
        netSales: a.netSales,
        creditNotesNet: a.credit,
        netCollected: a.netCollected,
        base,
        amount,
      });
    }
    return result;
  }

  async calculateForUser(userId: string, period: CommissionPeriod = monthPeriod()): Promise<CommissionResult | undefined> {
    return (await this.calculate(period, [userId])).get(userId);
  }
}
