import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { DateTime } from 'luxon';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { currentPeriod } from './goal-progress.service';
import { SellerGoalService } from './seller-goal.service';
import { isMidMonthAlert } from './commission-dashboard';

export interface GoalAlertPayload {
  goalId: string;
  sellerId: string;
  sellerName: string;
  /** YYYY-MM */
  period: string;
  metric: string;
  percent: number;
  actual: number;
  target: number;
}

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

/**
 * GoalAlertService
 *
 * Revisa cada pocas horas las metas del mes en curso y avisa a los administradores de los vendedores que, pasada
 * la mitad del mes, llevan menos de la mitad de su meta. Cada meta avisa una sola vez por mes: antes de emitir
 * se comprueba que no exista ya una notificación de esa meta, así que repetir la revisión es inofensivo.
 *
 * No usa un planificador externo: un temporizador simple basta porque la revisión es idempotente.
 * Se desactiva en pruebas y con DISABLE_GOAL_ALERTS=true.
 */
@Injectable()
export class GoalAlertService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('GoalAlertService');
  private timer?: NodeJS.Timeout;
  private startTimer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly goals: SellerGoalService,
    private readonly events: EventEmitter2,
  ) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || process.env.DISABLE_GOAL_ALERTS === 'true') return;
    // Primera revisión poco después de arrancar, luego cada 6 horas.
    this.startTimer = setTimeout(() => void this.safeRun(), 60_000);
    this.timer = setInterval(() => void this.safeRun(), SIX_HOURS_MS);
    this.startTimer.unref();
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.startTimer) clearTimeout(this.startTimer);
    if (this.timer) clearInterval(this.timer);
  }

  /** Emite las alertas pendientes del mes en curso y devuelve cuántas emitió. */
  async runOnce(now: DateTime = DateTimeUtil.now()): Promise<number> {
    const period = currentPeriod(now);
    const { sellers } = await this.goals.listForPeriod(period);
    let emitted = 0;

    for (const seller of sellers) {
      for (const goal of seller.goals) {
        if (!isMidMonthAlert(goal)) continue;
        if (await this.alreadyAlerted(goal.id)) continue;
        const payload: GoalAlertPayload = {
          goalId: goal.id,
          sellerId: seller.sellerId,
          sellerName: seller.sellerName,
          period,
          metric: goal.metric,
          percent: goal.percent,
          actual: goal.actual,
          target: goal.target,
        };
        this.events.emit('seller.goal-alert', payload);
        emitted++;
      }
    }
    return emitted;
  }

  private async alreadyAlerted(goalId: string): Promise<boolean> {
    const rows = await this.dataSource.query(`SELECT 1 FROM notifications WHERE type = 'goal_alert' AND metadata->>'goalId' = $1 LIMIT 1`, [goalId]);
    return rows.length > 0;
  }

  private async safeRun(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const emitted = await this.runOnce();
      if (emitted > 0) this.logger.log(`Alertas de meta emitidas: ${emitted}`);
    } catch (error) {
      this.logger.error('No se pudo revisar las alertas de meta', error as Error);
    } finally {
      this.running = false;
    }
  }
}
