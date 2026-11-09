export type NotificationIconKey = 'circlecheck' | 'circlex' | 'filetext' | 'userplus' | 'userx' | 'userpen' | 'truck' | 'package' | 'circlealert' | 'trianglealert' | 'bell';
import { NotificationType, NotificationPriority } from '../types/notification.types';

/**
 * Mapa de tipo de notificación a label en español
 */
const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  [NotificationType.TRANSACTION_CONFIRMED]: 'Transacción Confirmada',
  [NotificationType.TRANSACTION_CANCELLED]: 'Transacción Cancelada',
  [NotificationType.SALE_ORDER_CREATED]: 'Orden de Venta Creada',
  [NotificationType.PAYMENT_APPROVED]: 'Pago Aprobado',
  [NotificationType.PAYMENT_REJECTED]: 'Pago Rechazado',
  [NotificationType.CUSTOMER_CREATED]: 'Cliente Creado',
  [NotificationType.CUSTOMER_BLOCKED]: 'Cliente Bloqueado',
  [NotificationType.CUSTOMER_UPDATED]: 'Cliente Actualizado',
  [NotificationType.ORDER_SHIPPED]: 'Pedido Enviado',
  [NotificationType.LOW_INVENTORY]: 'Inventario Bajo',
  [NotificationType.SYSTEM_ERROR]: 'Error del Sistema',
  [NotificationType.SYSTEM_ALERT]: 'Alerta del Sistema',
};

/**
 * Obtener label de tipo de notificación en español
 */
export function getNotificationTypeLabel(type: string): string {
  return NOTIFICATION_TYPE_LABELS[type] || type;
}

/**
 * Mapa de prioridad a color Tailwind
 */
const PRIORITY_COLORS: Record<NotificationPriority, string> = {
  HIGH: 'text-error',
  NORMAL: 'text-foreground',
  LOW: 'text-neutral-500',
};

/**
 * Obtener color Tailwind para prioridad
 */
export function getPriorityColor(priority: NotificationPriority): string {
  return PRIORITY_COLORS[priority] || 'text-foreground';
}

/**
 * Mapa de prioridad a fondo Tailwind
 */
const PRIORITY_BG_COLORS: Record<NotificationPriority, string> = {
  HIGH: 'bg-error/10',
  NORMAL: 'bg-primary/10',
  LOW: 'bg-neutral/10',
};

/**
 * Obtener color de fondo Tailwind para prioridad
 */
export function getPriorityBgColor(priority: NotificationPriority): string {
  return PRIORITY_BG_COLORS[priority] || 'bg-neutral/10';
}

/**
 * Format fecha relativamente (ej: "hace 5 minutos")
 */
export function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) {
    return 'Ahora';
  } else if (minutes < 60) {
    return `Hace ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;
  } else if (hours < 24) {
    return `Hace ${hours} ${hours === 1 ? 'hora' : 'horas'}`;
  } else if (days < 7) {
    return `Hace ${days} ${days === 1 ? 'día' : 'días'}`;
  } else {
    return date.toLocaleDateString('es-CL', {
      day: 'numeric',
      month: 'short',
    });
  }
}

/**
 * Format fecha completa (ej: "25 de Marzo de 2026, 14:30")
 */
export function getFormattedDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Obtener icono por tipo de notificación (Material Symbols)
 */
const NOTIFICATION_ICONS: Record<string, NotificationIconKey> = {
  [NotificationType.TRANSACTION_CONFIRMED]: 'circlecheck',
  [NotificationType.TRANSACTION_CANCELLED]: 'circlex',
  [NotificationType.SALE_ORDER_CREATED]: 'filetext',
  [NotificationType.PAYMENT_APPROVED]: 'circlecheck',
  [NotificationType.PAYMENT_REJECTED]: 'circlex',
  [NotificationType.CUSTOMER_CREATED]: 'userplus',
  [NotificationType.CUSTOMER_BLOCKED]: 'userx',
  [NotificationType.CUSTOMER_UPDATED]: 'userpen',
  [NotificationType.ORDER_SHIPPED]: 'truck',
  [NotificationType.LOW_INVENTORY]: 'package',
  [NotificationType.SYSTEM_ERROR]: 'circlealert',
  [NotificationType.SYSTEM_ALERT]: 'trianglealert',
};

/**
 * Obtener el icono Lucide por tipo de notificación
 */
export function getNotificationIcon(type: string): NotificationIconKey {
  return NOTIFICATION_ICONS[type] || 'bell';
}
