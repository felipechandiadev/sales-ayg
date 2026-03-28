import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';

/**
 * Use Case: Get unread notification count for a user
 * Responsible for retrieving the count of unread notifications
 */
@Injectable()
export class GetUnreadCountService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(userId: string): Promise<number> {
    return this.notificationRepo.unreadCount(userId);
  }
}
