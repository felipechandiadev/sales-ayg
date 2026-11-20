import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Notification } from './domain/notification.entity';
import { NotificationService } from './application/notification.service';
import { NotificationReadService } from './application/notification-read.service';
import { NotificationWriteService } from './application/notification-write.service';
import { CreateNotificationService } from './application/create-notification.service';
import { NotifyTransactionConfirmedService } from './application/notify-transaction-confirmed.service';
import { NotifyPaymentApprovedService } from './application/notify-payment-approved.service';
import { NotifyCustomerBlockedService } from './application/notify-customer-blocked.service';
import { NotifyOrderShippedService } from './application/notify-order-shipped.service';
import { NotifySaleOrderCreatedService } from './application/notify-sale-order-created.service';
import { MarkNotificationReadService } from './application/mark-notification-read.service';
import { MarkAllNotificationsReadService } from './application/mark-all-notifications-read.service';
import { DeleteNotificationService } from './application/delete-notification.service';
import { ListNotificationsService } from './application/list-notifications.service';
import { GetNotificationByIdService } from './application/get-notification-by-id.service';
import { GetUnreadCountService } from './application/get-unread-count.service';
import { ListUnreadNotificationsService } from './application/list-unread-notifications.service';
import { NotificationRepository } from './infrastructure/notification.repository';
import { NotificationController } from './presentation/notification.controller';
import { NotificationGateway } from './presentation/notification.gateway';
import { TransactionConfirmedListener } from './application/listeners/transaction-confirmed.listener';
import { SaleOrderCreatedListener } from './application/listeners/sale-order-created.listener';
import { SaleConfirmedListener } from './application/listeners/sale-confirmed.listener';
import { CommissionUpdatedListener } from './application/listeners/commission-updated.listener';
import { CashSettlementListener } from './application/listeners/cash-settlement.listener';
import { NotifyCommissionUpdatedService } from './application/notify-commission-updated.service';
import { NotifyGoalMilestoneService } from './application/notify-goal-milestone.service';
import { GoalMilestoneListener } from './application/listeners/goal-milestone.listener';
import { NotifyCommissionStatementService } from './application/notify-commission-statement.service';
import { CommissionStatementListener } from './application/listeners/commission-statement.listener';
import { GoalAlertListener } from './application/listeners/goal-alert.listener';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification]),
    UserModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const jwtSecret = configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET;
        if (!jwtSecret) {
          throw new Error('JWT_SECRET is not configured');
        }
        return {
          secret: jwtSecret,
          signOptions: { expiresIn: '24h' },
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [
    // Aggregators/Facades
    NotificationReadService,
    NotificationWriteService,
    NotificationService,
    // Write use case services
    CreateNotificationService,
    NotifyTransactionConfirmedService,
    NotifyPaymentApprovedService,
    NotifyCustomerBlockedService,
    NotifyOrderShippedService,
    NotifySaleOrderCreatedService,
    NotifyCommissionUpdatedService,
    NotifyGoalMilestoneService,
    NotifyCommissionStatementService,
    MarkNotificationReadService,
    MarkAllNotificationsReadService,
    DeleteNotificationService,
    // Read use case services
    ListNotificationsService,
    GetNotificationByIdService,
    GetUnreadCountService,
    ListUnreadNotificationsService,
    // Infrastructure & listeners
    NotificationRepository,
    NotificationGateway,
    TransactionConfirmedListener,
    SaleOrderCreatedListener,
    SaleConfirmedListener,
    CommissionUpdatedListener,
    GoalMilestoneListener,
    CommissionStatementListener,
    GoalAlertListener,
    CashSettlementListener,
  ],
  controllers: [NotificationController],
  exports: [
    NotificationReadService,
    NotificationWriteService,
    NotificationService,
    CreateNotificationService,
    NotifyTransactionConfirmedService,
    NotifyPaymentApprovedService,
    NotifyCustomerBlockedService,
    NotifyOrderShippedService,
    NotifySaleOrderCreatedService,
    NotifyCommissionUpdatedService,
    NotifyGoalMilestoneService,
    NotifyCommissionStatementService,
    MarkNotificationReadService,
    MarkAllNotificationsReadService,
    DeleteNotificationService,
    ListNotificationsService,
    GetNotificationByIdService,
    GetUnreadCountService,
    ListUnreadNotificationsService,
    NotificationRepository,
    NotificationGateway,
  ],
})
export class NotificationModule {}
