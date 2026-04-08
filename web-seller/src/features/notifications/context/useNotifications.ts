'use client';

import { useContext } from 'react';
import { NotificationsContext, NotificationsContextType } from './NotificationContext';

/**
 * Hook para acceder a notificaciones desde cualquier componente
 * 
 * El WebSocket se mantiene activo globalmente
 * 
 * @example
 * const { notifications, unreadCount, markAsRead } = useNotifications();
 * 
 * @throws Error si se usa fuera de NotificationProvider
 */
export function useNotifications(): NotificationsContextType {
  const context = useContext(NotificationsContext);
  
  if (!context) {
    throw new Error(
      'useNotifications debe ser usado dentro de <NotificationProvider>. ' +
      'Asegúrate de envolver tu aplicación con <NotificationProvider> en el root layout.'
    );
  }

  return context;
}
