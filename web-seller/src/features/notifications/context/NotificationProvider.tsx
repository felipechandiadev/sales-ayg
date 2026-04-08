'use client';

import { useNotificationsSocket } from '../hooks/useNotificationsSocket';
import { NotificationsContext, NotificationProviderProps } from './NotificationContext';

/**
 * Provider global para notificaciones en tiempo real
 * 
 * Mantiene la conexión WebSocket activa en todo momento
 * mientras el usuario esté logueado, sin importar en qué página esté.
 * 
 * Uso:
 * - En root layout: <NotificationProvider>{children}</NotificationProvider>
 * - En cualquier componente: const notif = useNotifications();
 */
export function NotificationProvider({ children }: NotificationProviderProps) {
  // El hook mantiene la conexión WebSocket activa
  const notificationsState = useNotificationsSocket();

  return (
    <NotificationsContext.Provider value={notificationsState}>
      {children}
    </NotificationsContext.Provider>
  );
}
