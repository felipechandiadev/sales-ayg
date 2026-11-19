import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { Seller } from '../domain/seller.entity';
import { SellerGoal } from '../domain/seller-goal.entity';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { GoalProgressService, currentPeriod, reachedMilestone } from './goal-progress.service';

export interface GoalMilestonePayload {
  /** Usuario del vendedor al que se avisa. */
  userId: string;
  sellerId: string;
  goalId: string;
  period: string;
  metric: string;
  milestone: number;
  actual: number;
  target: number;
}

/**
 * GoalMilestoneService
 *
 * Avisa al vendedor cuando su avance cruza el 50%, 80% y 100% de una meta del mes en curso. Cada hito se avisa
 * una sola vez (la meta guarda el último avisado), aunque el avance baje y vuelva a subir por anulaciones.
 */
@Injectable()
export class GoalMilestoneService {
  private readonly logger = new Logger('GoalMilestoneService');

  constructor(
    private readonly dataSource: DataSource,
    private readonly progress: GoalProgressService,
    private readonly events: EventEmitter2,
  ) {}

  /** Revisa las metas del mes en curso del vendedor y avisa los hitos nuevos. */
  async checkUser(userId: string): Promise<void> {
    const seller = await this.dataSource.getRepository(Seller).findOne({ where: { user: { id: userId } } });
    if (!seller) return;
    const goals = await this.dataSource.getRepository(SellerGoal).find({
      where: { sellerId: seller.id, period: currentPeriod() },
    });
    if (goals.length === 0) return;

    const progress = await this.progress.progressFor(goals);
    for (const goal of goals) {
      const p = progress.find((x) => x.id === goal.id);
      if (!p) continue;
      const milestone = reachedMilestone(p.percent);
      if (milestone <= goal.notifiedMilestone) continue;

      // Condicional: si dos eventos llegan a la vez, solo uno gana y avisa.
      const result = await this.dataSource
        .createQueryBuilder()
        .update(SellerGoal)
        .set({ notifiedMilestone: milestone })
        .where('id = :id AND "notifiedMilestone" < :milestone', { id: goal.id, milestone })
        .execute();
      if (!result.affected) continue;

      const payload: GoalMilestonePayload = {
        userId,
        sellerId: seller.id,
        goalId: goal.id,
        period: goal.period,
        metric: goal.metric,
        milestone,
        actual: p.actual,
        target: p.target,
      };
      this.events.emit('seller.goal-milestone', payload);
    }
  }

  /**
   * Deja el último hito avisado al nivel actual sin avisar. Se usa al crear o cambiar una meta, para no
   * anunciar hitos que ya estaban cumplidos.
   */
  async resync(goals: SellerGoal[]): Promise<void> {
    if (goals.length === 0) return;
    const progress = await this.progress.progressFor(goals);
    for (const goal of goals) {
      const p = progress.find((x) => x.id === goal.id);
      await this.dataSource
        .getRepository(SellerGoal)
        .update({ id: goal.id }, { notifiedMilestone: p ? reachedMilestone(p.percent) : 0 });
    }
  }

  @OnEvent('sale.confirmed')
  async onSaleConfirmed(payload: { userId?: string }): Promise<void> {
    await this.safeCheck(payload?.userId);
  }

  @OnEvent('debt_commitment.payment_received')
  async onPaymentReceived(payload: { paymentTransactionId?: string }): Promise<void> {
    if (!payload?.paymentTransactionId) return;
    const payment = await this.dataSource
      .getRepository(Transaction)
      .createQueryBuilder('t')
      .select('t.userId', 'userId')
      .where('t.id = :id', { id: payload.paymentTransactionId })
      .getRawOne<{ userId: string }>();
    await this.safeCheck(payment?.userId);
  }

  private async safeCheck(userId?: string): Promise<void> {
    if (!userId) return;
    try {
      await this.checkUser(userId);
    } catch (error) {
      // El aviso nunca debe afectar a la venta o al cobro que lo originó.
      this.logger.error(`No se pudo revisar las metas del usuario ${userId}`, error as Error);
    }
  }
}
