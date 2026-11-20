import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from '../notification.service';
import { NotificationType } from '../dto/create-notification.dto';
import { NotificationGateway } from '../../presentation/notification.gateway';
import { UserRepository } from '../../../user/infrastructure/user.repository';

interface GoalAlertEvent {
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

const METRIC_LABEL: Record<string, string> = {
  SALES: 'ventas netas',
  COLLECTION: 'cobranza neta',
  NEW_CUSTOMERS: 'clientes nuevos',
};

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Texto del aviso al administrador cuando un vendedor va bajo la mitad de su meta pasada la mitad del mes. */
export function goalAlertMessage(event: GoalAlertEvent): { title: string; message: string } {
  const metric = METRIC_LABEL[event.metric] ?? event.metric.toLowerCase();
  const month = MONTHS[Number(event.period.slice(5, 7)) - 1] ?? event.period;
  return {
    title: 'Vendedor por debajo de su meta',
    message: `${event.sellerName} va al ${event.percent}% de su meta de ${metric} de ${month}, pasada la mitad del mes.`,
  };
}

/** Avisa a todos los administradores de una alerta de meta. Un fallo al avisar nunca afecta a la revisión. */
@Injectable()
export class GoalAlertListener {
  private readonly logger = new Logger('GoalAlertListener');

  constructor(
    private readonly notificationService: NotificationService,
    private readonly userRepository: UserRepository,
    @Inject(forwardRef(() => NotificationGateway))
    private readonly gateway: NotificationGateway,
  ) {}

  @OnEvent('seller.goal-alert')
  async onGoalAlert(event: GoalAlertEvent): Promise<void> {
    try {
      const { title, message } = goalAlertMessage(event);
      const admins = await this.userRepository.findAllAdmins();
      for (const admin of admins) {
        const notification = await this.notificationService.create({
          userId: admin.id,
          type: NotificationType.GOAL_ALERT,
          title,
          message,
          priority: 'NORMAL',
          action: '/admin/sellers/performance',
          channels: { web: true, mobile: false, email: false },
          metadata: {
            goalId: event.goalId,
            sellerId: event.sellerId,
            period: event.period,
            metric: event.metric,
            percent: event.percent,
            action: '/admin/sellers/performance',
          },
        });
        try {
          await this.gateway.sendNotificationToUser(admin.id, notification);
          await this.gateway.broadcastNotificationCount(admin.id);
        } catch (wsError) {
          this.logger.warn(`No se pudo enviar por WebSocket a ${admin.id}: ${wsError instanceof Error ? wsError.message : wsError}`);
        }
      }
    } catch (error) {
      this.logger.error('Error al avisar a los administradores', error instanceof Error ? error.stack : String(error));
    }
  }
}
