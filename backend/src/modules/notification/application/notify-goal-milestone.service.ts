import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../domain/notification.entity';
import { NotificationGateway } from '../presentation/notification.gateway';
import { NotificationType } from './dto/create-notification.dto';

const logger = new Logger('NotifyGoalMilestoneService');

export interface GoalMilestoneNotice {
  userId: string;
  sellerId: string;
  goalId: string;
  /** YYYY-MM */
  period: string;
  metric: string;
  milestone: number;
  actual: number;
  target: number;
}

const METRIC_LABEL: Record<string, string> = {
  SALES: 'ventas',
  COLLECTION: 'cobranza',
  NEW_CUSTOMERS: 'clientes nuevos',
};

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const money = (n: number) => `$${Math.round(n).toLocaleString('es-CL')}`;

/** Texto del aviso de un hito de meta. */
export function goalMilestoneMessage(notice: GoalMilestoneNotice): { title: string; message: string } {
  const metric = METRIC_LABEL[notice.metric] ?? notice.metric.toLowerCase();
  const month = MONTHS[Number(notice.period.slice(5, 7)) - 1] ?? notice.period;
  const fmt = notice.metric === 'NEW_CUSTOMERS' ? (n: number) => String(Math.round(n)) : money;
  const progress = `${fmt(notice.actual)} de ${fmt(notice.target)}`;

  if (notice.milestone >= 100) {
    return {
      title: '¡Meta cumplida!',
      message: `Cumpliste tu meta de ${metric} de ${month}: ${progress}.`,
    };
  }
  return {
    title: `Vas al ${notice.milestone}% de tu meta`,
    message: `Llevas ${progress} de tu meta de ${metric} de ${month}.`,
  };
}

/** Use Case: avisa al vendedor que alcanzó un hito (50%, 80% o 100%) de una de sus metas. */
@Injectable()
export class NotifyGoalMilestoneService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(notice: GoalMilestoneNotice): Promise<void> {
    const { title, message } = goalMilestoneMessage(notice);
    const notification = this.notificationRepo.create({
      type: NotificationType.GOAL_MILESTONE,
      title,
      message,
      icon: 'target',
      priority: notice.milestone >= 100 ? 'HIGH' : 'NORMAL',
      channels: { web: true, mobile: false, email: false },
      metadata: {
        sellerId: notice.sellerId,
        goalId: notice.goalId,
        period: notice.period,
        metric: notice.metric,
        milestone: notice.milestone,
        actual: notice.actual,
        target: notice.target,
      },
      user: { id: notice.userId } as Notification['user'],
    });

    try {
      const saved = await this.notificationRepo.save(notification);
      await this.notificationGateway.sendNotificationToUser(notice.userId, saved);
      await this.notificationGateway.broadcastNotificationCount(notice.userId);
    } catch (error) {
      logger.error('Error guardando o enviando el aviso de meta:', error);
    }
  }
}
