import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: List notifications for a user with pagination
 * Responsible for retrieving paginated notifications belonging to a user
 */
@Injectable()
export class ListNotificationsService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<{ notifications: Notification[]; total: number; pages: number }> {
    const [notifications, total] = await this.notificationRepo.findByUser(
      userId,
      page,
      limit,
    );
    return {
      notifications,
      total,
      pages: Math.ceil(total / limit),
    };
  }
}
