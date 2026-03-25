'use client';

import Link from 'next/link';
import { Notification } from '../types/notification.types';
import { NotificationItem } from './NotificationItem';

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}

/**
 * Componente: Dropdown popup de notificaciones (últimas 10)
 * Aparece cuando se clickea el bell icon en TopBar
 */
export function NotificationDropdown({
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
}: NotificationDropdownProps) {
  const hasNotifications = notifications.length > 0;

  return (
    <div className="absolute right-0 top-12 z-50 w-sm max-w-sm bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
        <h3 className="font-semibold text-foreground">Notificaciones</h3>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllAsRead}
            className="text-xs text-primary hover:text-primary/80 font-medium"
          >
            Marcar todas como leídas
          </button>
        )}
      </div>

      {/* Content */}
      <div className="max-h-96 overflow-y-auto">
        {hasNotifications ? (
          <div className="space-y-2 p-2">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={onMarkAsRead}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <div className="text-4xl mb-2">📭</div>
            <p className="text-sm text-neutral-600">
              No tienes notificaciones
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-200 bg-neutral">
        <Link
          href="/admin/notifications"
          className="text-sm text-primary font-medium hover:underline text-center block"
        >
          Ver todas las notificaciones →
        </Link>
      </div>
    </div>
  );
}
