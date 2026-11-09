import { Logger, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../domain/notification.entity';
import { User } from '../../user/domain/user.entity';
import { UserRepository } from '../../user/infrastructure/user.repository';
import { NotificationGateway } from '../presentation/notification.gateway';
import { CreateNotificationDto } from './dto/create-notification.dto';

const logger = new Logger('NotifySaleOrderCreatedService');

/**
 * Use Case: Notify all admins when a sale order is created
 * Sends notifications to all administrators about new sale orders
 */
@Injectable()
export class NotifySaleOrderCreatedService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly userRepository: UserRepository,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    transactionId: string,
    customerId: string,
    customerName: string,
    amount: number,
    sellerName: string,
  ): Promise<Notification[]> {
    // Get all admin users
    const admins = await this.userRepository.findAllAdmins();
    
    if (!admins || admins.length === 0) {
      logger.warn('[NotifySaleOrderCreatedService] No admins found to notify');
      return [];
    }

    logger.log(`[NotifySaleOrderCreatedService] Notifying ${admins.length} admins about new sale order`);

    // Create notification for each admin
    const notifications: Notification[] = [];
    
    for (const admin of admins) {
      const notification = this.notificationRepo.create({
        type: 'SALE_ORDER_CREATED',
        title: 'Nueva Nota de Venta',
        message: `Nueva nota de venta creada por ${sellerName}`,
        icon: 'document_check',
        action: `/sales-orders/${transactionId}`,
        priority: 'HIGH',
        channels: { web: true, mobile: true, email: false },
        metadata: {
          transactionId,
          customerId,
          customerName,
          amount,
          sellerName,
        },
        user: { id: admin.id } as any,
      });

      try {
        const savedNotification = await this.notificationRepo.save(notification);
        notifications.push(savedNotification);
        logger.log(`[NotifySaleOrderCreatedService] Notified admin ${admin.id}`);

        try {
          await this.notificationGateway.sendNotificationToUser(admin.id, savedNotification);
          await this.notificationGateway.broadcastNotificationCount(admin.id);
        } catch (emitError) {
          logger.error(
            `[NotifySaleOrderCreatedService] Error broadcasting notification to admin ${admin.id}:`,
            emitError,
          );
        }
      } catch (error) {
        logger.error(
          `[NotifySaleOrderCreatedService] Error notifying admin ${admin.id}:`,
          error,
        );
      }
    }

    return notifications;
  }
}
