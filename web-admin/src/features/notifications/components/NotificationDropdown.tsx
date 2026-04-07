'use client';

import Link from 'next/link';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { Badge } from '@/shared/components/ui/Badge';
import { Notification } from '../types/notification.types';
import { NotificationItem } from './NotificationItem';

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}

/**
 * Componente: Dropdown popup de notificaciones
 * - Usa Design System de proyecto (Card, Button, Badge)
 * - Filtra solo notificaciones no leídas
 * - Aparece cuando se clickea el bell icon en TopBar
 */
export function NotificationDropdown({
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
}: NotificationDropdownProps) {
  // Filtrar solo notificaciones no leídas
  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const hasUnreadNotifications = unreadNotifications.length > 0;

  return (
    <Card className="absolute right-0 top-12 z-50 w-sm max-w-sm shadow-lg overflow-hidden bg-surface">
      {/* Header */}
      <div className="px-4 py-3 border-b border-neutral-200 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-foreground">Notificaciones</h3>
          {hasUnreadNotifications && (
            <Badge variant="solid" size="small">
              {unreadCount}
            </Badge>
          )}
        </div>
        {hasUnreadNotifications && (
          <Button
            variant="text"
            size="small"
            onClick={onMarkAllAsRead}
            className="text-xs font-medium"
          >
            Marcar como leídas
          </Button>
        )}
      </div>

      {/* Content */}
      <div className="max-h-96 overflow-y-auto">
        {hasUnreadNotifications ? (
          <div className="space-y-1 p-2">
            {unreadNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={onMarkAsRead}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <div className="mb-2">
              <span className="material-symbols-outlined text-4xl text-muted-foreground">done_all</span>
            </div>
            <p className="text-sm text-neutral-600 font-medium">
              Todas las notificaciones han sido leídas
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      {hasUnreadNotifications && (
        <div className="px-4 py-3 border-t border-neutral-200 bg-surface-secondary">
          <Link href="/admin/notifications">
            <Button variant="text" size="small" className="w-full text-center">
              <span className="flex items-center justify-center gap-1">
                Ver todas
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </span>
            </Button>
          </Link>
        </div>
      )}
    </Card>
  );
}
