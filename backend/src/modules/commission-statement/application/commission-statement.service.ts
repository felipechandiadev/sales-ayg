import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, In, LessThan } from 'typeorm';
import { DateTime } from 'luxon';
import { Seller } from '../../seller/domain/seller.entity';
import { Ledger } from '../../transaction/domain/ledger.entity';
import { DocumentNumberService } from '../../transaction/application/document-number.service';
import { CommissionCalculatorService, PlanSnapshot } from '../../seller/application/commission-calculator.service';
import { assertPeriod, currentPeriod, periodRange } from '../../seller/application/goal-progress.service';
import { sellerDisplayName } from '../../seller/application/seller-goal.service';
import { AccountCodes } from '@shared/constants/account-codes';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import {
  CommissionStatement,
  CommissionStatementLine,
  StatementLineKind,
  StatementStatus,
} from '../domain/commission-statement.entity';
import { AdjustmentCandidate, applyAdjustments, buildDocLines } from './statement-lines';

export interface StatementView extends CommissionStatement {
  sellerName: string;
}

export interface StatementEvent {
  /** Usuario del vendedor al que se avisa. */
  userId: string;
  statementId: string;
  documentNumber: string;
  period: string;
  totalAmount: number;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function periodName(period: string): string {
  return `${MONTHS[Number(period.slice(5, 7)) - 1] ?? period} ${period.slice(0, 4)}`;
}

/**
 * CommissionStatementService
 *
 * Liquidación mensual de comisiones: generar (borrador revisable), aprobar (se contabiliza como comisión por
 * pagar) y pagar (sale del banco). Solo se liquidan meses cerrados. Una liquidación aprobada no se reescribe:
 * si después se anula un documento o se emite una nota de crédito de ese mes, la diferencia entra como ajuste
 * en la liquidación siguiente.
 */
@Injectable()
export class CommissionStatementService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly calculator: CommissionCalculatorService,
    private readonly documentNumbers: DocumentNumberService,
    private readonly events: EventEmitter2,
  ) {}

  // ---------- Consulta ----------

  async list(filters: { period?: string; status?: StatementStatus } = {}): Promise<StatementView[]> {
    const where: Record<string, unknown> = {};
    if (filters.period) where.period = assertPeriod(filters.period);
    if (filters.status) where.status = filters.status;
    const statements = await this.dataSource.getRepository(CommissionStatement).find({
      where,
      relations: ['seller', 'seller.user', 'seller.user.person'],
      order: { period: 'DESC', createdAt: 'DESC' },
    });
    return statements.map((s) => this.view(s));
  }

  async get(id: string): Promise<StatementView & { lines: CommissionStatementLine[] }> {
    const statement = await this.load(id);
    return this.withLines(statement);
  }

  /** Liquidaciones del vendedor autenticado. Los borradores no se muestran: aún no son definitivas. */
  async listForUser(userId: string): Promise<StatementView[]> {
    const statements = await this.dataSource.getRepository(CommissionStatement).find({
      where: { seller: { user: { id: userId } }, status: In([StatementStatus.APPROVED, StatementStatus.PAID]) },
      relations: ['seller', 'seller.user', 'seller.user.person'],
      order: { period: 'DESC' },
    });
    return statements.map((s) => this.view(s));
  }

  async getForUser(userId: string, id: string): Promise<StatementView & { lines: CommissionStatementLine[] }> {
    const statement = await this.load(id);
    if (statement.seller.user.id !== userId || statement.status === StatementStatus.DRAFT) {
      throw new ForbiddenException('No puedes ver esta liquidación');
    }
    return this.withLines(statement);
  }

  // ---------- Generación ----------

  /** Genera (o regenera, si sigue en borrador) la liquidación de un vendedor para un mes cerrado. */
  async generateForSeller(sellerId: string, periodInput: unknown, adminUserId: string): Promise<StatementView> {
    const period = assertPeriod(periodInput);
    if (period >= currentPeriod()) {
      throw new BadRequestException('Solo se pueden liquidar meses cerrados');
    }

    const seller = await this.dataSource.getRepository(Seller).findOne({ where: { id: sellerId }, relations: ['user', 'user.person'] });
    if (!seller) throw new NotFoundException('Vendedor no encontrado');

    const detail = await this.calculator.detail(periodRange(period), seller.user.id);
    if (!detail) throw new NotFoundException('Vendedor no encontrado');
    const { result, docs, rules, planSnapshot } = detail;

    const saved = await this.dataSource.transaction(async (manager) => {
      // Un solo generador a la vez por vendedor: dos clics simultáneos no deben crear dos liquidaciones.
      await manager.getRepository(Seller).createQueryBuilder('s').setLock('pessimistic_write').where('s.id = :id', { id: sellerId }).getOne();

      const repo = manager.getRepository(CommissionStatement);
      const existing = await repo.findOne({ where: { sellerId, period } });
      if (existing && existing.status !== StatementStatus.DRAFT) {
        throw new ConflictException(`La liquidación ${existing.documentNumber} de ${periodName(period)} ya está ${existing.status === StatementStatus.PAID ? 'pagada' : 'aprobada'}`);
      }
      if (existing) await manager.getRepository(CommissionStatementLine).delete({ statementId: existing.id });

      const adjustments = await this.adjustmentCandidates(seller, period, existing?.id);
      const { applied, total: adjustmentsAmount } = applyAdjustments(result.amount, adjustments);

      const statement = repo.create({
        ...(existing ?? {}),
        documentNumber: existing?.documentNumber ?? (await this.documentNumbers.next('COM', manager, CommissionStatement)),
        sellerId,
        period,
        status: StatementStatus.DRAFT,
        commissionType: result.type,
        percentage: result.percentage,
        planId: planSnapshot?.id ?? null,
        planName: planSnapshot?.name ?? null,
        planSnapshot: planSnapshot ?? null,
        attainmentPercent: planSnapshot && planSnapshot.goalTarget > 0 ? Math.round((result.base / planSnapshot.goalTarget) * 1000) / 10 : null,
        netSales: result.netSales,
        creditNotesNet: result.creditNotesNet,
        netCollected: result.netCollected,
        base: result.base,
        commissionAmount: result.amount,
        adjustmentsAmount,
        totalAmount: result.amount + adjustmentsAmount,
        generatedByUserId: adminUserId,
      });
      const savedStatement = await repo.save(statement);

      const lineRepo = manager.getRepository(CommissionStatementLine);
      const docLines = buildDocLines(docs, rules, planSnapshot).map((l) => lineRepo.create({ ...l, statementId: savedStatement.id }));
      const adjustmentLines = applied.map((a) =>
        lineRepo.create({
          statementId: savedStatement.id,
          kind: StatementLineKind.ADJUSTMENT,
          net: 0,
          commissionAmount: a.amount,
          sourceStatementId: a.sourceStatementId,
          note: `Ajuste de ${a.sourceDocumentNumber} (${periodName(a.sourcePeriod)}) por documentos anulados o notas de crédito posteriores`,
        }),
      );
      await lineRepo.save([...docLines, ...adjustmentLines]);
      return savedStatement;
    });

    return this.view(await this.load(saved.id));
  }

  /** Genera las liquidaciones de todos los vendedores para un mes cerrado, salvo las ya aprobadas o pagadas. */
  async generateForPeriod(periodInput: unknown, adminUserId: string): Promise<{ generated: number; skipped: Array<{ sellerId: string; sellerName: string; reason: string }> }> {
    const period = assertPeriod(periodInput);
    if (period >= currentPeriod()) throw new BadRequestException('Solo se pueden liquidar meses cerrados');

    const sellers = await this.dataSource.getRepository(Seller).find({ relations: ['user', 'user.person'] });
    let generated = 0;
    const skipped: Array<{ sellerId: string; sellerName: string; reason: string }> = [];
    for (const seller of sellers) {
      try {
        await this.generateForSeller(seller.id, period, adminUserId);
        generated++;
      } catch (error) {
        if (error instanceof ConflictException) {
          skipped.push({ sellerId: seller.id, sellerName: sellerDisplayName(seller), reason: error.message });
        } else {
          throw error;
        }
      }
    }
    return { generated, skipped };
  }

  async remove(id: string): Promise<void> {
    const statement = await this.dataSource.getRepository(CommissionStatement).findOne({ where: { id } });
    if (!statement) throw new NotFoundException('Liquidación no encontrada');
    if (statement.status !== StatementStatus.DRAFT) {
      throw new ConflictException('Solo se pueden eliminar liquidaciones en borrador');
    }
    await this.dataSource.getRepository(CommissionStatement).delete({ id });
  }

  // ---------- Aprobación y pago ----------

  /** Aprueba una liquidación: queda fija y se contabiliza como gasto de comisión contra comisiones por pagar. */
  async approve(id: string, adminUserId: string): Promise<StatementView> {
    const statement = await this.dataSource.transaction(async (manager) => {
      const locked = await this.lock(manager, id);
      if (locked.status !== StatementStatus.DRAFT) {
        throw new ConflictException('Solo se pueden aprobar liquidaciones en borrador');
      }
      locked.status = StatementStatus.APPROVED;
      locked.approvedByUserId = adminUserId;
      locked.approvedAt = new Date();
      await manager.getRepository(CommissionStatement).save(locked);

      if (locked.totalAmount > 0) {
        await this.post(manager, locked, AccountCodes.COMMISSION_EXPENSE, AccountCodes.COMMISSIONS_PAYABLE, `Comisión ${periodName(locked.period)} ${locked.documentNumber}`);
      }
      return locked;
    });
    await this.emit('commission-statement.approved', statement.id);
    return this.view(await this.load(statement.id));
  }

  /** Aprueba todas las liquidaciones en borrador de un mes. Las que fallen se cuentan aparte y quedan en borrador. */
  async approveAll(periodInput: unknown, adminUserId: string): Promise<{ approved: number; failed: number }> {
    const period = assertPeriod(periodInput);
    const drafts = await this.dataSource.getRepository(CommissionStatement).find({ where: { period, status: StatementStatus.DRAFT } });
    let approved = 0;
    let failed = 0;
    for (const draft of drafts) {
      try {
        await this.approve(draft.id, adminUserId);
        approved++;
      } catch {
        failed++;
      }
    }
    return { approved, failed };
  }

  /** Marca como pagadas todas las liquidaciones aprobadas de un mes, con una misma referencia (por ejemplo, una nómina). */
  async payAll(periodInput: unknown, adminUserId: string, reference?: string): Promise<{ paid: number; failed: number }> {
    const period = assertPeriod(periodInput);
    const approved = await this.dataSource.getRepository(CommissionStatement).find({ where: { period, status: StatementStatus.APPROVED } });
    let paid = 0;
    let failed = 0;
    for (const statement of approved) {
      try {
        await this.pay(statement.id, adminUserId, reference);
        paid++;
      } catch {
        failed++;
      }
    }
    return { paid, failed };
  }

  /** Marca la liquidación como pagada: saca el dinero del banco y salda la comisión por pagar. */
  async pay(id: string, adminUserId: string, reference?: string): Promise<StatementView> {
    const statement = await this.dataSource.transaction(async (manager) => {
      const locked = await this.lock(manager, id);
      if (locked.status !== StatementStatus.APPROVED) {
        throw new ConflictException('Solo se pueden pagar liquidaciones aprobadas');
      }
      locked.status = StatementStatus.PAID;
      locked.paidByUserId = adminUserId;
      locked.paidAt = new Date();
      locked.paymentReference = reference?.trim() || null;
      await manager.getRepository(CommissionStatement).save(locked);

      if (locked.totalAmount > 0) {
        await this.post(manager, locked, AccountCodes.COMMISSIONS_PAYABLE, AccountCodes.BANK, `Pago comisión ${periodName(locked.period)} ${locked.documentNumber}`);
      }
      return locked;
    });
    await this.emit('commission-statement.paid', statement.id);
    return this.view(await this.load(statement.id));
  }

  // ---------- Internos ----------

  /**
   * Diferencias de liquidaciones anteriores ya aprobadas o pagadas: se recalcula cada mes con los mismos
   * parámetros que se congelaron (plan y meta), de modo que solo cambian los documentos, y se resta lo aprobado
   * y lo que ya se ajustó en otras liquidaciones.
   */
  private async adjustmentCandidates(seller: Seller, period: string, excludeStatementId?: string): Promise<AdjustmentCandidate[]> {
    const priors = await this.dataSource.getRepository(CommissionStatement).find({
      where: { sellerId: seller.id, period: LessThan(period), status: In([StatementStatus.APPROVED, StatementStatus.PAID]) },
      order: { period: 'ASC' },
    });
    if (priors.length === 0) return [];

    const adjustedRows = await this.dataSource
      .getRepository(CommissionStatementLine)
      .createQueryBuilder('l')
      .select('l.sourceStatementId', 'sourceId')
      .addSelect('COALESCE(SUM(l.commissionAmount), 0)', 'total')
      .where('l.kind = :kind', { kind: StatementLineKind.ADJUSTMENT })
      .andWhere('l.sourceStatementId IN (:...ids)', { ids: priors.map((p) => p.id) })
      .andWhere(excludeStatementId ? 'l.statementId <> :exclude' : '1 = 1', { exclude: excludeStatementId })
      .groupBy('l.sourceStatementId')
      .getRawMany<{ sourceId: string; total: string }>();
    const adjusted = new Map(adjustedRows.map((r) => [r.sourceId, Number(r.total)]));

    const candidates: AdjustmentCandidate[] = [];
    for (const prior of priors) {
      const frozen = new Map<string, PlanSnapshot | null>([[seller.id, prior.planSnapshot ?? null]]);
      const recomputed = (await this.calculator.detail(periodRange(prior.period), seller.user.id, { frozenPlans: frozen }))?.result.amount ?? 0;
      candidates.push({
        sourceStatementId: prior.id,
        sourceDocumentNumber: prior.documentNumber,
        sourcePeriod: prior.period,
        delta: recomputed - prior.commissionAmount - (adjusted.get(prior.id) ?? 0),
      });
    }
    return candidates;
  }

  private async lock(manager: import('typeorm').EntityManager, id: string): Promise<CommissionStatement> {
    const locked = await manager
      .getRepository(CommissionStatement)
      .createQueryBuilder('c')
      .setLock('pessimistic_write')
      .where('c.id = :id', { id })
      .getOne();
    if (!locked) throw new NotFoundException('Liquidación no encontrada');
    return locked;
  }

  /** Asiento de dos líneas por el total de la liquidación, ligado a ella y sin transacción de venta. */
  private async post(
    manager: import('typeorm').EntityManager,
    statement: CommissionStatement,
    debitAccount: string,
    creditAccount: string,
    description: string,
  ): Promise<void> {
    const repo = manager.getRepository(Ledger);
    await repo.save([
      repo.create({ accountCode: debitAccount, debit: statement.totalAmount, credit: 0, transactionId: null, commissionStatementId: statement.id, description }),
      repo.create({ accountCode: creditAccount, debit: 0, credit: statement.totalAmount, transactionId: null, commissionStatementId: statement.id, description }),
    ]);
  }

  private async emit(event: string, statementId: string): Promise<void> {
    const statement = await this.load(statementId);
    const payload: StatementEvent = {
      userId: statement.seller.user.id,
      statementId: statement.id,
      documentNumber: statement.documentNumber,
      period: statement.period,
      totalAmount: statement.totalAmount,
    };
    // Aviso al vendedor: no debe afectar a la operación que ya quedó guardada.
    this.events.emit(event, payload);
  }

  private async load(id: string): Promise<CommissionStatement> {
    const statement = await this.dataSource.getRepository(CommissionStatement).findOne({
      where: { id },
      relations: ['seller', 'seller.user', 'seller.user.person'],
    });
    if (!statement) throw new NotFoundException('Liquidación no encontrada');
    return statement;
  }

  private async withLines(statement: CommissionStatement): Promise<StatementView & { lines: CommissionStatementLine[] }> {
    const lines = await this.dataSource.getRepository(CommissionStatementLine).find({ where: { statementId: statement.id } });
    // Documentos por fecha y los ajustes al final.
    lines.sort((a, b) => {
      if ((a.kind === StatementLineKind.ADJUSTMENT) !== (b.kind === StatementLineKind.ADJUSTMENT)) return a.kind === StatementLineKind.ADJUSTMENT ? 1 : -1;
      return (a.documentDate?.getTime() ?? 0) - (b.documentDate?.getTime() ?? 0);
    });
    return { ...this.view(statement), lines };
  }

  private view(statement: CommissionStatement): StatementView {
    const { seller, ...rest } = statement;
    return { ...(rest as CommissionStatement), sellerName: sellerDisplayName(seller) } as StatementView;
  }
}

/** Hora de Santiago legible, para los documentos exportados. */
export function formatSantiago(date: Date | null | undefined): string {
  if (!date) return '';
  return DateTime.fromJSDate(date, { zone: DateTimeUtil.TIMEZONE }).toFormat('dd-MM-yyyy HH:mm');
}
