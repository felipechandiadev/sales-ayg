import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../domain/transaction.entity';
import { Seller } from '../../../seller/domain/seller.entity';
import { Product } from '../../../product/domain/product.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { parseReportRange, roundPesos } from './date-range';
import { CommissionCalculatorService } from '../../../seller/application/commission-calculator.service';

interface VendorTotals {
  count: number;
  total: number;
}

/**
 * Ventas por vendedor en un periodo, comparadas con el periodo anterior de igual duración.
 * - Solo ventas confirmadas (SALE) no anuladas, por día de creación en hora de Santiago.
 * - growthPercent: variación del total frente al periodo anterior; null si el vendedor no vendió
 *   en ese periodo (con base cero la variación no está definida).
 * - summary.previousPeriod: el periodo contra el que se compara, para mostrarlo junto al porcentaje.
 * - commissionEarned: la calcula CommissionCalculatorService (neto, tipo de comisión y notas de crédito),
 *   igual que en el resto del sistema. Un vendedor de cobranza aparece aunque no tenga ventas en el periodo.
 * - topProductCategory no se calcula aquí: el campo queda fuera de la respuesta.
 */
@Injectable()
export class SalespersonAnalyticsService {
  constructor(
    @InjectRepository(Transaction) private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Seller) private readonly sellerRepo: Repository<Seller>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    private readonly commissions: CommissionCalculatorService,
  ) {}

  async execute(from: unknown, to: unknown, sellerId?: string) {
    const current = parseReportRange(from, to);
    const lengthMs = current.end.toMillis() - current.start.toMillis();
    const prevEnd = current.start.minus({ milliseconds: 1 });
    const prevStart = prevEnd.minus({ milliseconds: lengthMs });

    const sellerUserId = sellerId ? await this.userIdOfSeller(sellerId) : undefined;
    const [thisPeriod, lastPeriod, sellers, topCategories, commissionByUser] = await Promise.all([
      this.totalsByUser(current.start.toJSDate(), current.end.toJSDate(), sellerId),
      this.totalsByUser(prevStart.toJSDate(), prevEnd.toJSDate(), sellerId),
      this.sellerProfiles(),
      this.topCategoryByUser(current.start.toJSDate(), current.end.toJSDate(), sellerId),
      this.commissions.calculate(
        { start: current.start.toJSDate(), end: current.end.toJSDate() },
        sellerId ? (sellerUserId ? [sellerUserId] : []) : undefined,
      ),
    ]);

    // Vendedores con ventas en el periodo, más los de cobranza que cobraron aunque no hayan vendido.
    const included = new Map(thisPeriod);
    for (const [userId, commission] of commissionByUser) {
      if (!included.has(userId) && commission.grossCollected > 0 && commission.type === 'COLLECTION') {
        included.set(userId, { count: 0, total: 0 });
      }
    }

    const rows = [...included.entries()]
      .map(([userId, cur]) => {
        const profile = sellers.get(userId);
        const prev = lastPeriod.get(userId)?.total ?? 0;
        const total = roundPesos(cur.total);
        return {
          sellerId: profile?.sellerId ?? userId,
          sellerName: profile?.name ?? 'Sin nombre',
          totalSales: total,
          salesCount: cur.count,
          averageSaleValue: cur.count ? roundPesos(cur.total / cur.count) : 0,
          growthPercent: prev > 0 ? Math.round(((cur.total - prev) / prev) * 1000) / 10 : null,
          commissionEarned: commissionByUser.get(userId)?.amount ?? 0,
          ...(topCategories.get(userId) ? { topProductCategory: topCategories.get(userId) } : {}),
        };
      })
      .sort((a, b) => b.totalSales - a.totalSales)
      .map((row, index) => ({ ...row, ranking: index + 1 }));

    return {
      data: rows,
      summary: {
        totalSellers: rows.length,
        topSeller: rows[0] ?? null,
        period: `${current.days[0]} a ${current.days[current.days.length - 1]}`,
        previousPeriod: `${prevStart.toISODate()} a ${prevEnd.toISODate()}`,
      },
    };
  }

  /** Categoría con más ventas por vendedor, sumando las líneas (metadata.items) de sus ventas del periodo. */
  private async topCategoryByUser(start: Date, end: Date, sellerId?: string): Promise<Map<string, string>> {
    const sellerUserId = sellerId ? await this.userIdOfSeller(sellerId) : undefined;
    const sales = await this.transactionRepo
      .createQueryBuilder('t')
      .select(['t.userId', 't.metadata'])
      .where('t.type = :type', { type: TransactionType.SALE })
      .andWhere('t.isVoided = false')
      .andWhere('t.createdAt BETWEEN :start AND :end', { start, end })
      .getMany();

    const products = await this.productRepo.find({ relations: ['category'] });
    const categoryOf = new Map(products.map((p) => [p.id, p.category?.name]));

    const totals = new Map<string, Map<string, number>>();
    for (const sale of sales) {
      if (sellerId && sale.userId !== sellerUserId) continue;
      for (const item of sale.metadata?.items ?? []) {
        const category = categoryOf.get(item.productId);
        if (!category) continue;
        const perCategory = totals.get(sale.userId) ?? new Map<string, number>();
        perCategory.set(category, (perCategory.get(category) ?? 0) + Number(item.total || 0));
        totals.set(sale.userId, perCategory);
      }
    }

    const top = new Map<string, string>();
    for (const [userId, perCategory] of totals) {
      const [best] = [...perCategory.entries()].sort((a, b) => b[1] - a[1]);
      if (best) top.set(userId, best[0]);
    }
    return top;
  }

  private async userIdOfSeller(sellerId: string): Promise<string | undefined> {
    const seller = await this.sellerRepo.findOne({ where: { id: sellerId }, relations: ['user'] });
    return seller?.user?.id;
  }

  private async totalsByUser(start: Date, end: Date, sellerId?: string): Promise<Map<string, VendorTotals>> {
    const qb = this.transactionRepo
      .createQueryBuilder('t')
      .select('t.userId', 'userId')
      .addSelect('COUNT(t.id)', 'count')
      .addSelect('COALESCE(SUM(t.amount), 0)', 'total')
      .where('t.type = :type', { type: TransactionType.SALE })
      .andWhere('t.isVoided = false')
      .andWhere('t.createdAt BETWEEN :start AND :end', { start, end })
      .groupBy('t.userId');

    if (sellerId) {
      qb.innerJoin('sellers', 's', 's.userId = t.userId').andWhere('s.id = :sellerId', { sellerId });
    }

    const rows = await qb.getRawMany<{ userId: string; count: string; total: string }>();
    return new Map(rows.map((r) => [r.userId, { count: Number(r.count), total: Number(r.total) }]));
  }

  private async sellerProfiles(): Promise<Map<string, { sellerId: string; name: string; commissionPercentage: number }>> {
    const sellers = await this.sellerRepo.find({ relations: ['user', 'user.person'] });
    return new Map(
      sellers.map((s) => {
        const person = s.user?.person;
        const name = person ? `${person.firstName} ${person.lastName ?? ''}`.trim() : s.user?.userName ?? 'Sin nombre';
        return [s.user?.id ?? s.id, { sellerId: s.id, name, commissionPercentage: Number(s.commissionPercentage) || 0 }];
      }),
    );
  }
}
