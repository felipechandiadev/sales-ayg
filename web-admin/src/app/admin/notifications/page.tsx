'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useNotificationsSocket } from '@/features/notifications/hooks/useNotificationsSocket';
import { NotificationList } from '@/features/notifications/components/NotificationList';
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
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Notificaciones</h1>
          <p className="text-neutral-600">
            {isConnected ? (
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 bg-success rounded-full"></span>
                Conectado · Recibiendo notificaciones en tiempo real
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 bg-warning rounded-full animate-pulse"></span>
                Reconectando...
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Content */}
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
