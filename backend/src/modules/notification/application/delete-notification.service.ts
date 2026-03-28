import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';

/**
 * Use Case: Delete (soft delete) a notification
 * Responsible for soft-deleting a notification by ID
 */
@Injectable()
export class DeleteNotificationService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(id: string): Promise<void> {
    await this.notificationRepo.softDelete(id);
  }
}
