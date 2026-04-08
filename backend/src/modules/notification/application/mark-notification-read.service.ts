import { Injectable, Logger } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Mark a single notification as read
 * Responsible for marking an individual notification as read
 */
@Injectable()
export class MarkNotificationReadService {
  private readonly logger = new Logger('MarkNotificationReadService');

  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(id: string): Promise<Notification> {
    this.logger.log(`[execute] Starting to mark notification ${id} as read`);
    try {
      const result = await this.notificationRepo.markAsRead(id);
      this.logger.log(`[execute] Successfully marked notification ${id} as read. Result:`, result);
      return result;
    } catch (error) {
      this.logger.error(`[execute] Error marking notification ${id} as read:`, error);
      throw error;
    }
  }
}
