'use client';

import { useRef, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications } from '@/features/notifications/context/useNotifications';

/** Pantalla a la que lleva cada tipo de notificación, si corresponde. */
const DESTINATIONS: Record<string, string> = {
  GOAL_MILESTONE: '/home',
  COMMISSION_STATEMENT: '/liquidaciones',
};

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Formatea a tiempo relativo (hace 5 segundos, hace 1 hora, etc)
 */
function formatTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Ahora';
  if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `Hace ${Math.floor(seconds / 86400)}d`;

  return date.toLocaleDateString('es-CL');
}

/**
 * Dropdown que muestra las notificaciones sin leer
 * Se abre al hacer click en el icono de campana en el Header
 */
export function NotificationDropdown({ isOpen, onClose }: NotificationDropdownProps) {
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [isScrolling, setIsScrolling] = useState(false);

  // Obtener solo notificaciones sin leer
  const unreadNotifications = notifications.filter(n => !n.isRead);

  // Cerrar dropdown cuando hace click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNotificationClick = async (notificationId: string, type?: string) => {
    await markAsRead(notificationId);
    const destination = type ? DESTINATIONS[type] : undefined;
    if (destination) {
      onClose();
      router.push(destination);
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute top-full right-0 mt-2 w-96 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden"
    >
      {/* Header del dropdown */}
      <div className="bg-gradient-to-r from-blue-50 to-slate-50 px-4 py-3 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Notificaciones</h3>
            {unreadCount > 0 && (
              <p className="text-xs text-slate-500 mt-0.5">
                {unreadCount} {unreadCount === 1 ? 'notificación sin leer' : 'notificaciones sin leer'}
              </p>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
              title="Marcar todas como leídas"
            >
              ✓ Marcar todas
            </button>
          )}
        </div>
      </div>

      {/* Lista de notificaciones */}
      <div
        className="max-h-96 overflow-y-auto"
        onScroll={() => setIsScrolling(true)}
        onScrollEnd={() => setIsScrolling(false)}
      >
        {unreadNotifications.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="text-3xl mb-2">🎉</div>
            <p className="text-sm text-slate-500">No tienes notificaciones sin leer</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {unreadNotifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleNotificationClick(notification.id, notification.type)}
                className={`px-4 py-3 cursor-pointer transition-all hover:bg-blue-50 ${
                  !notification.isRead ? 'bg-blue-50/50' : 'bg-white'
                }`}
              >
                <div className="flex gap-3">
                  {/* Icono de tipo de notificación */}
                  <div className="flex-shrink-0 text-lg mt-0.5">
                    {notification.type === 'TRANSACTION_CONFIRMED' ? '✅' : '📬'}
                  </div>

                  {/* Contenido */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900 truncate">
                        {notification.title}
                      </h4>
                      {!notification.isRead && (
                        <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-1.5" />
                      )}
                    </div>

                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {notification.message}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <time className="text-xs text-slate-400">
                        {formatTimeAgo(notification.createdAt)}
                      </time>

                      {notification.priority === 'high' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                          Urgente
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer del dropdown */}
      {unreadNotifications.length > 0 && (
        <div className="bg-slate-50 px-4 py-3 border-t border-slate-200">
          <a
            href="/(main)/notificaciones"
            onClick={onClose}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors inline-flex items-center gap-1"
          >
            Ver todas las notificaciones
            <span>→</span>
          </a>
        </div>
      )}
    </div>
  );
}
