import { Injectable } from '@nestjs/common';
import { ListNotificationsService } from './list-notifications.service';
import { GetNotificationByIdService } from './get-notification-by-id.service';
import { GetUnreadCountService } from './get-unread-count.service';
import { ListUnreadNotificationsService } from './list-unread-notifications.service';
import { Notification } from '../domain/notification.entity';

/**
 * Notification Read Service - Aggregator
 * 
 * This service delegates all read operations to specialized use case services.
 * It serves as a compatibility layer for existing code while maintaining
 * the separation of concerns.
 */
@Injectable()
export class NotificationReadService {
  constructor(
    private readonly listNotificationsService: ListNotificationsService,
    private readonly getNotificationByIdService: GetNotificationByIdService,
    private readonly getUnreadCountService: GetUnreadCountService,
    private readonly listUnreadNotificationsService: ListUnreadNotificationsService,
  ) {}

  async listNotifications(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<{ notifications: Notification[]; total: number; pages: number }> {
    return this.listNotificationsService.execute(userId, page, limit);
  }

  async getById(id: string): Promise<Notification> {
    return this.getNotificationByIdService.execute(id);
  }

  async unreadCount(userId: string): Promise<number> {
    return this.getUnreadCountService.execute(userId);
  }

  async getUnread(userId: string): Promise<Notification[]> {
    return this.listUnreadNotificationsService.execute(userId);
  }
}
