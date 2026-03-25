import { Injectable, BadRequestException } from '@nestjs/common';
import { NotificationRepository } from '../infrastructure/notification.repository';
import { CreateNotificationDto, NotificationType } from './dto/create-notification.dto';
import { Notification } from '../domain/notification.entity';
import { User } from '../../user/domain/user.entity';

@Injectable()
export class NotificationService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  async createNotification(
    createDto: CreateNotificationDto,
  ): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: createDto.type,
      title: createDto.title,
      message: createDto.message,
      icon: createDto.icon,
      action: createDto.action,
      priority: createDto.priority || 'NORMAL',
      channels: createDto.channels || { web: true, mobile: false, email: false },
      metadata: createDto.metadata,
      user: { id: createDto.userId } as User,
    });

    return this.notificationRepo.save(notification);
  }

  async notifyTransactionConfirmed(
    userId: string,
    transactionId: string,
    amount: number,
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: NotificationType.TRANSACTION_CONFIRMED,
      title: 'Transacción Confirmada',
      message: `Tu transacción por $${amount.toLocaleString()} ha sido confirmada`,
      icon: 'check_circle',
      action: `/transactions/${transactionId}`,
      priority: 'HIGH',
      channels: { web: true, mobile: true, email: true },
      metadata: { transactionId },
    });
  }

  async notifyPaymentApproved(
    userId: string,
    paymentId: string,
    amount: number,
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: NotificationType.PAYMENT_APPROVED,
      title: 'Pago Aprobado',
      message: `Tu pago por $${amount.toLocaleString()} ha sido aprobado`,
      icon: 'payment',
      action: `/payments/${paymentId}`,
      priority: 'HIGH',
      channels: { web: true, mobile: true, email: true },
      metadata: { paymentId },
    });
  }

  async notifyCustomerBlocked(
    userId: string,
    customerId: string,
    reason: string,
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: NotificationType.CUSTOMER_BLOCKED,
      title: 'Cliente Bloqueado',
      message: `El cliente ha sido bloqueado. Razón: ${reason}`,
      icon: 'block',
      priority: 'HIGH',
      channels: { web: true, mobile: false, email: true },
      metadata: { customerId, reason },
    });
  }

  async notifyOrderShipped(
    userId: string,
    orderId: string,
    trackingNumber: string,
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: NotificationType.ORDER_SHIPPED,
      title: 'Orden Enviada',
      message: `Tu orden ha sido enviada. Tracking: ${trackingNumber}`,
      icon: 'local_shipping',
      action: `/orders/${orderId}`,
      priority: 'NORMAL',
      channels: { web: true, mobile: true, email: true },
      metadata: { orderId, trackingNumber },
    });
  }

  async listNotifications(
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

  async getById(id: string): Promise<Notification> {
    const notification = await this.notificationRepo.findOne({ where: { id } });
    if (!notification) {
      throw new BadRequestException('Notification not found');
    }
    return notification;
  }

  async markAsRead(id: string): Promise<Notification> {
    return this.notificationRepo.markAsRead(id);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepo.markAllAsRead(userId);
  }

  async delete(id: string): Promise<void> {
    await this.notificationRepo.softDelete(id);
  }

  async unreadCount(userId: string): Promise<number> {
    return this.notificationRepo.unreadCount(userId);
  }

  async getUnread(userId: string): Promise<Notification[]> {
    return this.notificationRepo.findUnreadByUser(userId);
  }
}
