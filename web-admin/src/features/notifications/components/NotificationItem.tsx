'use client';

import { Card } from '@/shared/components/ui/Card';
import { Badge } from '@/shared/components/ui/Badge';
import { Notification } from '../types/notification.types';
import {
  getNotificationTypeLabel,
  getRelativeTime,
  getPriorityColor,
  getNotificationIcon,
} from '../utils/notificationHelpers';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function NotificationItem({
  notification,
  onMarkAsRead,
  onDelete,
}: NotificationItemProps) {
  const handleClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
  };

  return (
    <Card
      className={`
        p-3 cursor-pointer transition-all border
        ${notification.isRead ? 'bg-surface border-neutral-100' : 'bg-primary/8 border-primary/20'}
        hover:shadow-md hover:border-primary/40
      `}
      onClick={handleClick}
    >
      <div className="flex gap-3">
        {/* Icono */}
        <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-primary/10 text-primary">
          <span className="material-symbols-outlined text-lg">
            {getNotificationIcon(notification.type)}
          </span>
        </div>

        {/* Contenido */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1">
              <h4 className="font-semibold text-sm text-foreground">
                {notification.title}
              </h4>
              <p className="text-xs text-neutral-600 line-clamp-2">
                {notification.message}
              </p>
            </div>

            {!notification.isRead && (
              <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-1" />
            )}
          </div>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-neutral-500">
              {getRelativeTime(notification.createdAt)}
            </span>
            <Badge 
              variant="outlined" 
              size="small"
              className="text-xs"
            >
              {getNotificationTypeLabel(notification.type)}
            </Badge>
          </div>
        </div>

        {/* Acciones */}
        {onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="flex-shrink-0 text-neutral-400 hover:text-error text-sm material-symbols-outlined transition-colors"
            title="Eliminar"
          >
            close
          </button>
        )}
      </div>
    </Card>
  );
}
