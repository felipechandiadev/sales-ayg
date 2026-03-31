/**
 * Tipos de notificación disponibles en el sistema
 */
export enum NotificationType {
  // Transacciones
  TRANSACTION_CONFIRMED = 'TRANSACTION_CONFIRMED',
  TRANSACTION_CANCELLED = 'TRANSACTION_CANCELLED',
  SALE_ORDER_CREATED = 'SALE_ORDER_CREATED',
  
  // Pagos
  PAYMENT_APPROVED = 'PAYMENT_APPROVED',
  PAYMENT_REJECTED = 'PAYMENT_REJECTED',
  
  // Clientes
  CUSTOMER_CREATED = 'CUSTOMER_CREATED',
  CUSTOMER_BLOCKED = 'CUSTOMER_BLOCKED',
  CUSTOMER_UPDATED = 'CUSTOMER_UPDATED',
  
  // Usuarios
  ORDER_SHIPPED = 'ORDER_SHIPPED',
  LOW_INVENTORY = 'LOW_INVENTORY',
  
  // Sistema
  SYSTEM_ERROR = 'SYSTEM_ERROR',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
}

/**
 * Niveles de prioridad de notificación
 */
export type NotificationPriority = 'HIGH' | 'NORMAL' | 'LOW';

/**
 * Canales de envío de notificación
 */
export interface NotificationChannels {
  web: boolean;
  mobile: boolean;
  email: boolean;
}

/**
 * Estructura base de una notificación
 */
export interface Notification {
  id: string;
  type: NotificationType | string;
  title: string;
  message: string;
  icon?: string;
  action?: string;
  priority: NotificationPriority;
  isRead: boolean;
  readAt?: string | null;
  channels: NotificationChannels;
  createdAt: string;
  updatedAt: string;
  userId?: string;
}

/**
 * Respuesta de lista de notificaciones
 */
export interface NotificationsResponse {
  notifications: Notification[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/**
 * Parámetros de query para obtener notificaciones
 */
export interface NotificationsQueryParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: string;
  priority?: NotificationPriority;
}

/**
 * Payload de WebSocket para notificación nueva
 */
export interface WebSocketNotificationPayload {
  notification: Notification;
  timestamp: string;
}

/**
 * Payload de WebSocket para actualizar count de no leídas
 */
export interface WebSocketUnreadCountPayload {
  unreadCount: number;
  timestamp: string;
}

/**
 * Estado local del hook de notificaciones
 */
export interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  isConnected: boolean;
  error: string | null;
}
