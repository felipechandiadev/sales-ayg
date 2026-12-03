import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository , FindOneOptions } from 'typeorm';
import { Notification } from '../domain/notification.entity';

@Injectable()
export class NotificationRepository {
  private readonly logger = new Logger('NotificationRepository');

  constructor(
    @InjectRepository(Notification)
    private readonly repo: Repository<Notification>,
  ) {}

  async findByUser(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<[Notification[], number]> {
    return this.repo.findAndCount({
      where: { user: { id: userId } },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findUnreadByUser(userId: string): Promise<Notification[]> {
    this.logger.log(`[findUnreadByUser] Fetching unread notifications for user ${userId}`);
    const result = await this.repo.find({
      where: { user: { id: userId }, isRead: false },
      order: { createdAt: 'DESC' },
    });
    this.logger.log(`[findUnreadByUser] Found ${result.length} unread notifications for user ${userId}`);
    result.forEach((notif, index) => {
      this.logger.log(`[findUnreadByUser] Notification ${index}:`, { id: notif.id, isRead: notif.isRead, title: notif.title });
    });
    return result;
  }

  async findByType(userId: string, type: string): Promise<Notification[]> {
    return this.repo.find({
      where: { user: { id: userId }, type },
      order: { createdAt: 'DESC' },
    });
  }

  async markAsRead(notificationId: string): Promise<Notification> {
    this.logger.log(`[markAsRead] Updating notification ${notificationId} with isRead=true`);
    
    const updateResult = await this.repo.update({ id: notificationId }, {
      isRead: true,
      readAt: new Date(),
    });
    
    this.logger.log(`[markAsRead] Update result for ${notificationId}:`, updateResult);
    
    const updated = await this.repo.findOne({ where: { id: notificationId } });
    
    if (!updated) {
      this.logger.error(`[markAsRead] Notification ${notificationId} not found after update`);
      throw new Error('Notification not found');
    }
    
    this.logger.log(`[markAsRead] Notification ${notificationId} after update:`, { id: updated.id, isRead: updated.isRead, readAt: updated.readAt });
    return updated;
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.repo.update(
      { user: { id: userId }, isRead: false },
      { isRead: true, readAt: new Date() },
    );
  }

  async unreadCount(userId: string): Promise<number> {
    return this.repo.count({
      where: { user: { id: userId }, isRead: false },
    });
  }

  async deleteAllByUser(userId: string): Promise<void> {
    await this.repo.softDelete({
      user: { id: userId },
    });
  }

  async softDelete(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }

  create(notification: Partial<Notification>): Notification {
    return this.repo.create(notification);
  }

  async save(notification: Notification): Promise<Notification> {
    return this.repo.save(notification);
  }

  async findOne(options: FindOneOptions<Notification>): Promise<Notification | null> {
    return this.repo.findOne(options);
  }
}
