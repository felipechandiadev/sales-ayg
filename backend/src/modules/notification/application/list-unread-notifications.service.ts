import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: List unread notifications for a user
 * Responsible for retrieving all unread notifications belonging to a user
 */
@Injectable()
export class ListUnreadNotificationsService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(userId: string): Promise<Notification[]> {
    return this.notificationRepo.findUnreadByUser(userId);
  }
}
