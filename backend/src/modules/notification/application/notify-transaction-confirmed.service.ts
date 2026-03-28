import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { CreateNotificationDto, NotificationType } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Notify when a transaction is confirmed
 * Sends a notification to the user when their transaction has been confirmed
 */
@Injectable()
export class NotifyTransactionConfirmedService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(
    userId: string,
    transactionId: string,
    amount: number,
  ): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: NotificationType.TRANSACTION_CONFIRMED,
      title: 'Transacción Confirmada',
      message: `Tu transacción por $${amount.toLocaleString()} ha sido confirmada`,
      icon: 'check_circle',
      action: `/transactions/${transactionId}`,
      priority: 'HIGH',
      channels: { web: true, mobile: true, email: true },
      metadata: { transactionId },
      user: { id: userId } as any,
    });

    return this.notificationRepo.save(notification);
  }
}
