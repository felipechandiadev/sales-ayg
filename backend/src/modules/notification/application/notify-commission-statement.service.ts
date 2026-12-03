import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../domain/notification.entity';
import { NotificationGateway } from '../presentation/notification.gateway';
import { NotificationType } from './dto/create-notification.dto';

const logger = new Logger('NotifyCommissionStatementService');

export interface CommissionStatementNotice {
  /** Usuario del vendedor al que se avisa. */
  userId: string;
  statementId: string;
  documentNumber: string;
  /** YYYY-MM */
  period: string;
  totalAmount: number;
}

export type CommissionStatementStage = 'approved' | 'paid';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Texto del aviso de una liquidación aprobada o pagada. */
export function commissionStatementMessage(
  stage: CommissionStatementStage,
  notice: CommissionStatementNotice,
): { title: string; message: string } {
  const month = `${MONTHS[Number(notice.period.slice(5, 7)) - 1] ?? notice.period} ${notice.period.slice(0, 4)}`;
  const amount = `$${Math.round(notice.totalAmount).toLocaleString('es-CL')}`;
  return stage === 'approved'
    ? {
        title: 'Liquidación de comisión aprobada',
        message: `Tu liquidación de ${month} (${notice.documentNumber}) fue aprobada por ${amount}.`,
      }
    : {
        title: 'Comisión pagada',
        message: `Se pagó tu liquidación de ${month} (${notice.documentNumber}) por ${amount}.`,
      };
}

/** Use Case: avisa al vendedor que una liquidación de comisión fue aprobada o pagada. */
@Injectable()
export class NotifyCommissionStatementService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(stage: CommissionStatementStage, notice: CommissionStatementNotice): Promise<void> {
    const { title, message } = commissionStatementMessage(stage, notice);
    const notification = this.notificationRepo.create({
      type: NotificationType.COMMISSION_STATEMENT,
      title,
      message,
      icon: 'wallet',
      priority: 'HIGH',
      channels: { web: true, mobile: false, email: false },
      metadata: {
        stage,
        statementId: notice.statementId,
        documentNumber: notice.documentNumber,
        period: notice.period,
        totalAmount: notice.totalAmount,
      },
      user: { id: notice.userId } as Notification['user'],
    });

    try {
      const saved = await this.notificationRepo.save(notification);
      await this.notificationGateway.sendNotificationToUser(notice.userId, saved);
      await this.notificationGateway.broadcastNotificationCount(notice.userId);
    } catch (error) {
      logger.error('Error guardando o enviando el aviso de liquidación:', error);
    }
  }
}
