export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  priority?: 'low' | 'normal' | 'high';
  createdAt: string;
  metadata?: any;
}

export type NotificationType = 
  | 'TRANSACTION_CONFIRMED'
  | 'TRANSACTION_CANCELLED'
  | 'SALE_ORDER_CREATED'
  | 'PAYMENT_APPROVED'
  | 'PAYMENT_REJECTED'
  | 'CUSTOMER_CREATED'
  | 'CUSTOMER_BLOCKED'
  | 'CUSTOMER_UPDATED'
  | 'ORDER_SHIPPED'
  | 'COMMISSION_UPDATED'
  | 'GOAL_MILESTONE'
  | 'COMMISSION_STATEMENT'
  | 'LOW_INVENTORY'
  | 'SYSTEM_ERROR'
  | 'SYSTEM_ALERT';

export interface WebSocketNotificationPayload {
  type: NotificationType;
  notification: Notification;
}

export interface WebSocketUnreadCountPayload {
  count: number;
}

export interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  isConnected: boolean;
  error: string | null;
}

export interface NotificationsQueryParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationType;
  priority?: string;
}

export interface NotificationsResponse {
  data: Notification[];
  total: number;
  page: number;
  limit: number;
}
