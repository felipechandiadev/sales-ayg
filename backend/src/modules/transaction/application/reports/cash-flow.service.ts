import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Transaction } from '../../domain/transaction.entity';
import { Payment } from '../../../payments/domain/payment.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { dayOf, parseReportRange, roundPesos } from './date-range';

/**
 * Flujo de caja diario.
 * - Ingresos: cobros a clientes (CUSTOMER_PAYMENT, no anulados) por día de creación.
 * - Egresos: pagos a proveedores (payments) por fecha de pago.
 * - Balance: acumulado dentro del rango (no incluye saldos anteriores a "from").
 */
@Injectable()
export class CashFlowService {
  constructor(
    @InjectRepository(Transaction) private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
  ) {}

  async execute(from: unknown, to: unknown) {
    const range = parseReportRange(from, to);

    const [collections, payments] = await Promise.all([
      this.transactionRepo.find({
        where: {
          type: TransactionType.CUSTOMER_PAYMENT,
          isVoided: false,
          createdAt: Between(range.start.toJSDate(), range.end.toJSDate()),
        },
        select: ['id', 'amount', 'createdAt'],
      }),
      this.paymentRepo.find({
        where: { paymentDate: Between(range.start.toJSDate(), range.end.toJSDate()) },
        select: ['id', 'amount', 'paymentDate'],
      }),
    ]);

    const byDay = new Map(range.days.map((day) => [day, { ingresos: 0, egresos: 0, count: 0 }]));
    for (const c of collections) {
      const bucket = byDay.get(dayOf(c.createdAt));
      if (bucket) {
        bucket.ingresos += Number(c.amount) || 0;
        bucket.count += 1;
      }
    }
    for (const p of payments) {
      const bucket = byDay.get(dayOf(p.paymentDate));
      if (bucket) {
        bucket.egresos += Number(p.amount) || 0;
        bucket.count += 1;
      }
    }

    let balance = 0;
    const data = range.days.map((day) => {
      const b = byDay.get(day)!;
      const ingresos = roundPesos(b.ingresos);
      const egresos = roundPesos(b.egresos);
      const neto = ingresos - egresos;
      balance += neto;
      return { period: day, ingresos, egresos, neto, balance, transactionCount: b.count };
    });

    const totalIngresos = data.reduce((s, r) => s + r.ingresos, 0);
    const totalEgresos = data.reduce((s, r) => s + r.egresos, 0);
    const periodDays = data.length;
    return {
      data,
      summary: {
        totalIngresos,
        totalEgresos,
        totalNeto: totalIngresos - totalEgresos,
        avgDaily: roundPesos((totalIngresos - totalEgresos) / periodDays),
        periodDays,
      },
    };
  }
}
