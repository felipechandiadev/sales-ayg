import { Injectable } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';

/**
 * Use Case: Create a generic notification
 * Responsible for creating a new notification with custom content
 */
@Injectable()
export class CreateNotificationService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async execute(createDto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: createDto.type,
      title: createDto.title,
      message: createDto.message,
      icon: createDto.icon,
      action: createDto.action,
      priority: createDto.priority || 'NORMAL',
      channels: createDto.channels || { web: true, mobile: false, email: false },
      metadata: createDto.metadata,
      user: { id: createDto.userId } as Notification['user'],
    });

    return this.notificationRepo.save(notification);
  }
}
