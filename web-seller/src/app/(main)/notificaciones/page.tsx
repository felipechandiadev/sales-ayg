'use client';

import { useEffect } from 'react';
import { useNotificationsSocket } from '@/features/notifications/hooks/useNotificationsSocket';

export default function NotificacionesPage() {
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead } = useNotificationsSocket();

  useEffect(() => {
    document.title = `${unreadCount > 0 ? `(${unreadCount}) ` : ''}Notificaciones - Seller App`;
  }, [unreadCount]);

  if (isLoading) {
    return (
      <main className="p-6 pb-32">
        <div className="text-center py-8">
          <p className="text-sm text-slate-600">Cargando notificaciones...</p>
        </div>
      </main>
    );
  }

  const unreadNotifications = notifications.filter(n => !n.isRead);

  return (
    <main className="p-6 space-y-4 pb-32">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">
          Notificaciones ({unreadCount})
        </h1>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
          >
            Marcar todas como leídas
          </button>
        )}
      </div>

      {unreadNotifications.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-xs text-slate-500">No hay notificaciones nuevas</p>
        </div>
      ) : (
        <div className="space-y-2">
          {unreadNotifications.map((notif) => {
            const fechaObj = new Date(notif.createdAt);
            const ahora = new Date();
            const diffMs = ahora.getTime() - fechaObj.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const diffHoras = Math.floor(diffMs / 3600000);
            const diffDias = Math.floor(diffMs / 86400000);

            let timeText = '';
            if (diffMins < 1) timeText = 'justo ahora';
            else if (diffMins < 60) timeText = `hace ${diffMins}m`;
            else if (diffHoras < 24) timeText = `hace ${diffHoras}h`;
            else timeText = `hace ${diffDias}d`;

            return (
              <div
                key={notif.id}
                className="rounded-lg p-3 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1">
                    <p className="font-semibold text-xs text-slate-900">{notif.title}</p>
                    <p className="text-xs text-slate-700 mt-1">{notif.message}</p>
                    <p className="text-xs text-slate-500 mt-1">{timeText}</p>
                  </div>
                  <button
                    onClick={() => markAsRead(notif.id)}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium flex-shrink-0"
                  >
                    ✓
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
