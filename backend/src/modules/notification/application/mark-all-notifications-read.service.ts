import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';

/**
 * Use Case: Mark all notifications as read for a user
 * Responsible for marking all notifications belonging to a user as read
 */
@Injectable()
export class MarkAllNotificationsReadService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(userId: string): Promise<void> {
    await this.notificationRepo.markAllAsRead(userId);
  }
}
