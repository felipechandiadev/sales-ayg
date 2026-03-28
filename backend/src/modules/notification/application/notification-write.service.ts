import { Injectable } from '@nestjs/common';
import { CreateNotificationService } from './create-notification.service';
import { NotifyTransactionConfirmedService } from './notify-transaction-confirmed.service';
import { NotifyPaymentApprovedService } from './notify-payment-approved.service';
import { NotifyCustomerBlockedService } from './notify-customer-blocked.service';
import { NotifyOrderShippedService } from './notify-order-shipped.service';
import { MarkNotificationReadService } from './mark-notification-read.service';
import { MarkAllNotificationsReadService } from './mark-all-notifications-read.service';
import { DeleteNotificationService } from './delete-notification.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Notification Write Service - Aggregator
 * 
 * This service delegates all write operations to specialized use case services.
 * It serves as a compatibility layer for existing code while maintaining
 * the separation of concerns.
 */
@Injectable()
export class NotificationWriteService {
  constructor(
    private readonly createNotificationService: CreateNotificationService,
    private readonly notifyTransactionConfirmedService: NotifyTransactionConfirmedService,
    private readonly notifyPaymentApprovedService: NotifyPaymentApprovedService,
    private readonly notifyCustomerBlockedService: NotifyCustomerBlockedService,
    private readonly notifyOrderShippedService: NotifyOrderShippedService,
    private readonly markNotificationReadService: MarkNotificationReadService,
    private readonly markAllNotificationsReadService: MarkAllNotificationsReadService,
    private readonly deleteNotificationService: DeleteNotificationService,
  ) {}

  async createNotification(createDto: CreateNotificationDto): Promise<Notification> {
    return this.createNotificationService.execute(createDto);
  }

  async notifyTransactionConfirmed(
    userId: string,
    transactionId: string,
    amount: number,
  ): Promise<Notification> {
    return this.notifyTransactionConfirmedService.execute(userId, transactionId, amount);
  }

  async notifyPaymentApproved(
    userId: string,
    paymentId: string,
    amount: number,
  ): Promise<Notification> {
    return this.notifyPaymentApprovedService.execute(userId, paymentId, amount);
  }

  async notifyCustomerBlocked(
    userId: string,
    customerId: string,
    reason: string,
  ): Promise<Notification> {
    return this.notifyCustomerBlockedService.execute(userId, customerId, reason);
  }

  async notifyOrderShipped(
    userId: string,
    orderId: string,
    trackingNumber: string,
  ): Promise<Notification> {
    return this.notifyOrderShippedService.execute(userId, orderId, trackingNumber);
  }

  async markAsRead(id: string): Promise<Notification> {
    return this.markNotificationReadService.execute(id);
  }

  async markAllAsRead(userId: string): Promise<void> {
    return this.markAllNotificationsReadService.execute(userId);
  }

  async delete(id: string): Promise<void> {
    return this.deleteNotificationService.execute(id);
  }
}

