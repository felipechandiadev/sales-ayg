import { Logger, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../domain/notification.entity';
import { NotificationGateway } from '../presentation/notification.gateway';
import { NotificationType } from './dto/create-notification.dto';

const logger = new Logger('NotifyCommissionUpdatedService');

export interface CommissionUpdatePayload {
  /** User ID of the seller to notify */
  userId: string;
  sellerId: string;
  sellerName: string;
  oldCommissionType?: string;
  newCommissionType?: string;
  oldCommissionPercentage: number;
  newCommissionPercentage: number;
  planChanged?: boolean;
  oldPlanName?: string;
  newPlanName?: string;
}

/**
 * Use Case: Notify a seller when their commission settings are updated.
 * Sends a web notification directly to the seller's user account.
 */
@Injectable()
export class NotifyCommissionUpdatedService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(payload: CommissionUpdatePayload): Promise<void> {
    const {
      userId,
      sellerName,
      oldCommissionType,
      newCommissionType,
      oldCommissionPercentage,
      newCommissionPercentage,
    } = payload;

    const COMMISSION_TYPE_LABEL: Record<string, string> = {
      SALES: 'Por Ventas',
      COLLECTION: 'Por Cobranza',
    };

    const typeChangeLine =
      newCommissionType && oldCommissionType && oldCommissionType !== newCommissionType
        ? ` Tipo: ${COMMISSION_TYPE_LABEL[oldCommissionType] ?? oldCommissionType} → ${COMMISSION_TYPE_LABEL[newCommissionType] ?? newCommissionType}.`
        : '';

    const percentageLine =
      oldCommissionPercentage !== newCommissionPercentage
        ? ` Porcentaje: ${Number(oldCommissionPercentage).toFixed(2)}% → ${Number(newCommissionPercentage).toFixed(2)}%.`
        : '';

    const planLine = payload.planChanged
      ? payload.newPlanName
        ? ` Plan escalonado: ${payload.newPlanName}.`
        : ' Se quitó tu plan escalonado.'
      : '';

    const message = `Tu comisión ha sido actualizada.${typeChangeLine}${percentageLine}${planLine}`;

    const notification = this.notificationRepo.create({
      type: NotificationType.COMMISSION_UPDATED,
      title: 'Actualización de Comisión',
      message,
      icon: 'percent',
      priority: 'HIGH',
      channels: { web: true, mobile: false, email: false },
      metadata: {
        sellerId: payload.sellerId,
        sellerName,
        oldCommissionType,
        newCommissionType,
        oldCommissionPercentage,
        newCommissionPercentage,
      },
      user: { id: userId } as Notification['user'],
    });

    try {
      const saved = await this.notificationRepo.save(notification);

      await this.notificationGateway.sendNotificationToUser(userId, saved);
      await this.notificationGateway.broadcastNotificationCount(userId);

      logger.log(`[NotifyCommissionUpdatedService] Notified seller user ${userId}`);
    } catch (error) {
      logger.error('[NotifyCommissionUpdatedService] Error saving/broadcasting notification:', error);
    }
  }
}
