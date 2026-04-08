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
      {/* WebSocket Connection Status */}
      <WebSocketConnectionStatus
        isConnected={isConnected}
        socket={socket}
        unreadCount={unreadCount}
        error={error}
      />

      {/* Notification Permissions Control */}
      <NotificationPermissionsControl />

      {/* Notifications List */}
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
