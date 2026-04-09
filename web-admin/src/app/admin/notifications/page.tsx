'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useNotificationsSocket } from '@/features/notifications/hooks/useNotificationsSocket';
import { NotificationList } from '@/features/notifications/components/NotificationList';
import { NotificationPermissionsControl } from '@/features/notifications/components/NotificationPermissionsControl';
import { WebSocketConnectionStatus } from '@/features/notifications/components/WebSocketConnectionStatus';
import { notificationsService } from '@/features/notifications/services/notifications.service';

/**
 * Página: Lista completa de notificaciones
 * Ubicación: /admin/notifications
 */
export default function NotificationsPage() {
  const { data: session } = useSession();
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    isConnected,
    markAsRead,
    markAllAsRead,
    setNotifications,
    socket,
  } = useNotificationsSocket();

  // Cargar notificaciones al montar la página
  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const token = (session?.user as any)?.accessToken;
        if (!session?.user || !token) return;

        // Fetch notificaciones del backend
        const response = await notificationsService.getNotifications(
          {
            page: 1,
            limit: 50,
          },
          token
        );

        if (response?.notifications) {
          setNotifications(response.notifications);
        }
      } catch (err) {
        console.error('Error loading notifications:', err);
      }
    };

    loadNotifications();
  }, [session, setNotifications]);

  // Manejar eliminación de notificación
  const handleDelete = async (id: string) => {
    try {
      const token = (session?.user as any)?.accessToken;
      if (!token) {
        throw new Error('No access token available for delete notification');
      }

      await notificationsService.deleteNotification(id, token);
      setNotifications(notifications.filter((n) => n.id !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Fila superior 50/50 */}
      <div className="grid grid-cols-2 gap-6">
        {/* Izquierda: Configuración de notificaciones */}
        <div className="bg-white rounded-lg border border-gray-200 p-5 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide text-neutral-500">
            Configuración
          </h2>
          {/* Estado WebSocket */}
          <WebSocketConnectionStatus
            isConnected={isConnected}
            socket={socket}
            unreadCount={unreadCount}
            error={error}
          />
          <div className="border-t border-gray-100" />
          {/* Permisos del navegador */}
          <NotificationPermissionsControl />
        </div>

        {/* Derecha: Resumen de notificaciones */}
        <div className="bg-white rounded-lg border border-gray-200 p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">Todas las notificaciones</h2>
            <p className="text-sm text-neutral-600 mt-1">
              Total: {notifications.length} notificaciones
              {unreadCount > 0 && ` (${unreadCount} sin leer)`}
            </p>
          </div>
          {unreadCount > 0 && (
            <div className="mt-4">
              <button
                onClick={markAllAsRead}
                className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                Marcar todas como leídas
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Lista de notificaciones */}
      <NotificationList
        notifications={notifications}
        isLoading={isLoading}
        error={error}
        onMarkAsRead={markAsRead}
        onDelete={handleDelete}
        onMarkAllAsRead={markAllAsRead}
      />
    </div>
  );
}
