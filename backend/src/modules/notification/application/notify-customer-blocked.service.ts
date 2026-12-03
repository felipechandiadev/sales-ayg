import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { NotificationType } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Notify when a customer is blocked
 * Sends a notification to the user when a customer account has been blocked
 */
@Injectable()
export class NotifyCustomerBlockedService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(
    userId: string,
    customerId: string,
    reason: string,
  ): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: NotificationType.CUSTOMER_BLOCKED,
      title: 'Cliente Bloqueado',
      message: `El cliente ha sido bloqueado. Razón: ${reason}`,
      icon: 'block',
      priority: 'HIGH',
      channels: { web: true, mobile: false, email: true },
      metadata: { customerId, reason },
      user: { id: userId } as Notification['user'],
    });

    return this.notificationRepo.save(notification);
  }
}
