'use client';

import { useState } from 'react';
import type { Notification, NotificationType } from '../types/notification.types';
import { NotificationItem } from './NotificationItem';
import { getNotificationTypeLabel } from '../utils/notificationHelpers';

interface NotificationListProps {
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
  onMarkAllAsRead: () => void;
}

/**
 * Componente: Lista completa de notificaciones para /admin/notifications page
 */
export function NotificationList({
  notifications,
  isLoading,
  error,
  onMarkAsRead,
  onDelete,
  onMarkAllAsRead,
}: NotificationListProps) {
  const [filterRead, setFilterRead] = useState<'all' | 'unread' | 'read'>('all');
  const [filterType, setFilterType] = useState<string>('all');

  // Aplicar filtros
  const filtered = notifications.filter((n) => {
    const readMatch =
      filterRead === 'all' || (filterRead === 'unread' && !n.isRead) || (filterRead === 'read' && n.isRead);
    const typeMatch = filterType === 'all' || n.type === filterType;
    return readMatch && typeMatch;
  });

  // Extraer tipos únicos para selectores
  const uniqueTypes = Array.from(
    new Set(notifications.map((n) => n.type))
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-4">
      {/* Resumen */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-foreground">Todas las notificaciones</h2>
            <p className="text-sm text-neutral-600">
              Total: {notifications.length} notificaciones
              {unreadCount > 0 && ` (${unreadCount} sin leer)`}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllAsRead}
              className="px-4 py-2 text-sm bg-primary text-white rounded hover:bg-primary/80"
            >
              Marcar todas como leídas
            </button>
          )}
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-neutral-700 block mb-2">
            Filtrar por estado
          </label>
          <select
            value={filterRead}
            onChange={(e) => setFilterRead(e.target.value as any)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">Todas</option>
            <option value="unread">Sin leer</option>
            <option value="read">Leídas</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-neutral-700 block mb-2">
            Filtrar por tipo
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">Todos los tipos</option>
            {uniqueTypes.map((type) => (
              <option key={type} value={type}>
                {getNotificationTypeLabel(type)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-error/10 border border-error text-error rounded-lg p-4 text-sm">
          Error: {error}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-neutral-600 mt-2">Cargando notificaciones...</p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <div className="text-3xl mb-2">📭</div>
          <p className="text-sm text-neutral-600">
            {notifications.length === 0 ? 'No tienes notificaciones.' : 'No hay notificaciones con estos filtros.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkAsRead={onMarkAsRead}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
