import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { NotificationType } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Notify when a payment is approved
 * Sends a notification to the user when their payment has been approved
 */
@Injectable()
export class NotifyPaymentApprovedService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(
    userId: string,
    paymentId: string,
    amount: number,
  ): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: NotificationType.PAYMENT_APPROVED,
      title: 'Pago Aprobado',
      message: `Tu pago por $${amount.toLocaleString()} ha sido aprobado`,
      icon: 'payment',
      action: `/payments/${paymentId}`,
      priority: 'HIGH',
      channels: { web: true, mobile: true, email: true },
      metadata: { paymentId },
      user: { id: userId } as Notification['user'],
    });

    return this.notificationRepo.save(notification);
  }
}
