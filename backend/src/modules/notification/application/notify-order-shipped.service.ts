import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { NotificationType } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Notify when an order is shipped
 * Sends a notification to the user when their order has been shipped
 */
@Injectable()
export class NotifyOrderShippedService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(
    userId: string,
    orderId: string,
    trackingNumber: string,
  ): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: NotificationType.ORDER_SHIPPED,
      title: 'Orden Enviada',
      message: `Tu orden ha sido enviada. Tracking: ${trackingNumber}`,
      icon: 'local_shipping',
      action: `/orders/${orderId}`,
      priority: 'NORMAL',
      channels: { web: true, mobile: true, email: true },
      metadata: { orderId, trackingNumber },
      user: { id: userId } as Notification['user'],
    });

    return this.notificationRepo.save(notification);
  }
}
