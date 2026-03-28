import { Injectable, BadRequestException } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Get a notification by ID
 * Responsible for retrieving a single notification by its ID
 */
@Injectable()
export class GetNotificationByIdService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(id: string): Promise<Notification> {
    const notification = await this.notificationRepo.findOne({ where: { id } });
    if (!notification) throw new BadRequestException('Notification not found');
    return notification;
  }
}
