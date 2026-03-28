import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Mark a single notification as read
 * Responsible for marking an individual notification as read
 */
@Injectable()
export class MarkNotificationReadService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(id: string): Promise<Notification> {
    return this.notificationRepo.markAsRead(id);
  }
}
