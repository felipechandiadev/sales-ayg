import { Injectable } from '@nestjs/common';
import { NotificationReadService } from './notification-read.service';
import { NotificationWriteService } from './notification-write.service';
import { CreateNotificationService } from './create-notification.service';
import { NotifyTransactionConfirmedService } from './notify-transaction-confirmed.service';
import { NotifyPaymentApprovedService } from './notify-payment-approved.service';
import { NotifyCustomerBlockedService } from './notify-customer-blocked.service';
import { NotifyOrderShippedService } from './notify-order-shipped.service';
import { MarkNotificationReadService } from './mark-notification-read.service';
import { MarkAllNotificationsReadService } from './mark-all-notifications-read.service';
import { DeleteNotificationService } from './delete-notification.service';
import { ListNotificationsService } from './list-notifications.service';
import { GetNotificationByIdService } from './get-notification-by-id.service';
import { GetUnreadCountService } from './get-unread-count.service';
import { ListUnreadNotificationsService } from './list-unread-notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Notification Service - Aggregator/Facade
 * 
 * This service acts as a facade/aggregator that delegates to individual use case services.
 * It provides a unified interface for all notification operations while maintaining
 * Single Responsibility Principle by delegating to specialized services.
 * 
 * @example
 * // Use case approach - delegate to specific services
 * const notification = await notificationService.notify.transactionConfirmed(userId, txId, amount);
 * 
 * @example
 * // Or use direct methods for backward compatibility
 * const notification = await notificationService.notifyTransactionConfirmed(userId, txId, amount);
 */
@Injectable()
export class NotificationService {
  constructor(
    private readonly read: NotificationReadService,
    private readonly write: NotificationWriteService,
    // Write use case services
    private readonly createNotificationService: CreateNotificationService,
    private readonly notifyTransactionConfirmedService: NotifyTransactionConfirmedService,
    private readonly notifyPaymentApprovedService: NotifyPaymentApprovedService,
    private readonly notifyCustomerBlockedService: NotifyCustomerBlockedService,
    private readonly notifyOrderShippedService: NotifyOrderShippedService,
    private readonly markNotificationReadService: MarkNotificationReadService,
    private readonly markAllNotificationsReadService: MarkAllNotificationsReadService,
    private readonly deleteNotificationService: DeleteNotificationService,
    // Read use case services
    private readonly listNotificationsService: ListNotificationsService,
    private readonly getNotificationByIdService: GetNotificationByIdService,
    private readonly getUnreadCountService: GetUnreadCountService,
    private readonly listUnreadNotificationsService: ListUnreadNotificationsService,
  ) {}

  // ========== WRITE OPERATIONS ==========

  /**
   * Create a generic notification with custom content
   * @param dto - Notification creation data
   * @returns The created notification
   */
  async create(dto: CreateNotificationDto): Promise<Notification> {
    return this.createNotificationService.execute(dto);
  }

  /**
   * Notify user of transaction confirmation
   * @param userId - The user ID to notify
   * @param transactionId - The transaction ID
   * @param amount - The transaction amount
   * @returns The created notification
   */
  async notifyTransactionConfirmed(
    userId: string,
    transactionId: string,
    amount: number,
  ): Promise<Notification> {
    return this.notifyTransactionConfirmedService.execute(userId, transactionId, amount);
  }

  /**
   * Notify user of payment approval
   * @param userId - The user ID to notify
   * @param paymentId - The payment ID
   * @param amount - The payment amount
   * @returns The created notification
   */
  async notifyPaymentApproved(
    userId: string,
    paymentId: string,
    amount: number,
  ): Promise<Notification> {
    return this.notifyPaymentApprovedService.execute(userId, paymentId, amount);
  }

  /**
   * Notify user of customer being blocked
   * @param userId - The user ID to notify
   * @param customerId - The blocked customer ID
   * @param reason - The reason for blocking
   * @returns The created notification
   */
  async notifyCustomerBlocked(
    userId: string,
    customerId: string,
    reason: string,
  ): Promise<Notification> {
    return this.notifyCustomerBlockedService.execute(userId, customerId, reason);
  }

  /**
   * Notify user of order shipment
   * @param userId - The user ID to notify
   * @param orderId - The order ID
   * @param trackingNumber - The tracking number
   * @returns The created notification
   */
  async notifyOrderShipped(
    userId: string,
    orderId: string,
    trackingNumber: string,
  ): Promise<Notification> {
    return this.notifyOrderShippedService.execute(userId, orderId, trackingNumber);
  }

  /**
   * Mark a single notification as read
   * @param id - The notification ID
   * @returns The updated notification
   */
  async markAsRead(id: string): Promise<Notification> {
    return this.markNotificationReadService.execute(id);
  }

  /**
   * Mark all notifications as read for a user
   * @param userId - The user ID
   */
  async markAllAsRead(userId: string): Promise<void> {
    return this.markAllNotificationsReadService.execute(userId);
  }

  /**
   * Delete (soft delete) a notification
   * @param id - The notification ID
   */
  async delete(id: string): Promise<void> {
    return this.deleteNotificationService.execute(id);
  }

  // ========== READ OPERATIONS ==========

  /**
   * List notifications for a user with pagination
   * @param userId - The user ID
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   * @returns Paginated notifications
   */
  async listNotifications(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<{ notifications: Notification[]; total: number; pages: number }> {
    return this.listNotificationsService.execute(userId, page, limit);
  }

  /**
   * Get a notification by ID
   * @param id - The notification ID
   * @returns The notification
   */
  async getById(id: string): Promise<Notification> {
    return this.getNotificationByIdService.execute(id);
  }

  /**
   * Get unread notification count for a user
   * @param userId - The user ID
   * @returns The unread count
   */
  async unreadCount(userId: string): Promise<number> {
    return this.getUnreadCountService.execute(userId);
  }

  /**
   * Get all unread notifications for a user
   * @param userId - The user ID
   * @returns Array of unread notifications
   */
  async getUnread(userId: string): Promise<Notification[]> {
    return this.listUnreadNotificationsService.execute(userId);
  }
}

