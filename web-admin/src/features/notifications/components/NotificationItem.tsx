'use client';

import { Bell, CircleAlert, CircleCheck, CircleX, FileText, Package, TriangleAlert, Truck, UserPen, UserPlus, UserX } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card } from '@felipechandiadev/ui';
import { Notification } from '../types/notification.types';
import {
  getRelativeTime,
  getNotificationIcon,
} from '../utils/notificationHelpers';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDelete?: (id: string) => void;
}

/** Pantalla a la que lleva cada tipo de notificación, si corresponde. */
const NOTIFICATION_DESTINATIONS: Record<string, string> = {
  GOAL_ALERT: '/admin/sellers/goals',
  GOAL_MILESTONE: '/admin/sellers/goals',
  COMMISSION_STATEMENT: '/admin/sellers/statements',
};

const NOTIFICATION_ICON_COMPONENTS = {
  circlecheck: CircleCheck,
  circlex: CircleX,
  filetext: FileText,
  userplus: UserPlus,
  userx: UserX,
  userpen: UserPen,
  truck: Truck,
  package: Package,
  circlealert: CircleAlert,
  trianglealert: TriangleAlert,
  bell: Bell,
} as const;

export function NotificationItem({
  notification,
  onMarkAsRead,
  onDelete,
}: NotificationItemProps) {
  const router = useRouter();
  const destination = NOTIFICATION_DESTINATIONS[notification.type];
  const handleClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    if (destination) router.push(destination);
  };
  const NotificationIcon = NOTIFICATION_ICON_COMPONENTS[getNotificationIcon(notification.type)];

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
          <NotificationIcon size={18} />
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
          </div>
        </div>

        {/* Acciones */}
        {onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="flex-shrink-0 text-neutral-400 hover:text-error text-lg transition-colors font-light"
            title="Eliminar"
          >
            ×
          </button>
        )}
      </div>
    </Card>
  );
}
