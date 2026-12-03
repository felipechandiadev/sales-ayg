import { IsString, IsUUID, IsOptional, IsEnum, IsObject } from 'class-validator';

export enum NotificationType {
  TRANSACTION_CONFIRMED = 'transaction_confirmed',
  PAYMENT_APPROVED = 'payment_approved',
  PAYMENT_REJECTED = 'payment_rejected',
  CUSTOMER_BLOCKED = 'customer_blocked',
  CUSTOMER_UNBLOCKED = 'customer_unblocked',
  ORDER_SHIPPED = 'order_shipped',
  ORDER_DELIVERED = 'order_delivered',
  ORDER_CANCELLED = 'order_cancelled',
  INVOICE_GENERATED = 'invoice_generated',
  INVOICE_OVERDUE = 'invoice_overdue',
  LOW_STOCK_ALERT = 'low_stock_alert',
  NEW_CUSTOMER = 'new_customer',
  USER_REGISTERED = 'user_registered',
  SELLER_REGISTERED = 'seller_registered',
  COMMISSION_UPDATED = 'commission_updated',
  GOAL_MILESTONE = 'goal_milestone',
  COMMISSION_STATEMENT = 'commission_statement',
  GOAL_ALERT = 'goal_alert',
  CASH_SETTLEMENT_SUBMITTED = 'cash_settlement_submitted',
  CASH_SETTLEMENT_CONFIRMED = 'cash_settlement_confirmed',
  CASH_SETTLEMENT_REJECTED = 'cash_settlement_rejected',
  SYSTEM_ALERT = 'system_alert',
}

export type NotificationPriority = 'HIGH' | 'NORMAL' | 'LOW';

export interface NotificationChannels {
  web: boolean;
  mobile: boolean;
  email: boolean;
}

export class CreateNotificationDto {
  @IsUUID()
  userId: string = '';

  @IsEnum(NotificationType)
  type: NotificationType = NotificationType.SYSTEM_ALERT;

  @IsString()
  title: string = '';

  @IsString()
  message: string = '';

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsEnum(['HIGH', 'NORMAL', 'LOW'])
  priority?: NotificationPriority;

  @IsOptional()
  @IsObject()
  channels?: NotificationChannels;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
