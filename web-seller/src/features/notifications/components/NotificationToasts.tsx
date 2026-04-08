'use client';

import { useEffect, useState } from 'react';
import { useNotifications } from '@/features/notifications/context/useNotifications';
import type { Notification } from '../types/notification.types';

/**
 * Componente que muestra notificaciones flotantes (toasts)
 * Se puede agregar en el root layout para que se muestren globalmente
 * 
 * @example
 * En layout.tsx:
 * <NotificationToasts />
 */
export function NotificationToasts() {
  const { notifications } = useNotifications();
  const [displayedToasts, setDisplayedToasts] = useState<Notification[]>([]);

  // Mostrar solo las últimas notificaciones sin leer
  useEffect(() => {
    const unread = notifications.filter(n => !n.isRead).slice(0, 2);
    setDisplayedToasts(unread);

    // Auto-remover después de 5 segundos
    const timer = setTimeout(() => {
      setDisplayedToasts([]);
    }, 5000);

    return () => clearTimeout(timer);
  }, [notifications]);

  if (displayedToasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 space-y-2 pointer-events-none">
      {displayedToasts.map((notif) => (
        <div
          key={notif.id}
          className="bg-white rounded-lg shadow-lg p-4 border-l-4 border-blue-500 max-w-xs animate-in slide-in-from-top-4 fade-in pointer-events-auto"
        >
          <div className="flex items-start gap-3">
            <span className="text-lg flex-shrink-0">
              {notif.type.includes('error') && '❌'}
              {notif.type.includes('success') && '✅'}
              {notif.type.includes('warning') && '⚠️'}
              {!notif.type.includes('error') &&
                !notif.type.includes('success') &&
                !notif.type.includes('warning') &&
                'ℹ️'}
            </span>
            <div className="flex-1">
              <p className="font-semibold text-sm text-slate-900">{notif.title}</p>
              <p className="text-xs text-slate-600 mt-1">{notif.message}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
