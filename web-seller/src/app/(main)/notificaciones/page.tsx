'use client';

import { useState } from 'react';
import { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useNotifications } from '@/features/notifications/context/useNotifications';
import { markNotificationReadAction } from '@/features/notifications/actions/mark-notification-read.action';

// Función para limpiar emojis del título
function cleanTitle(title: string): string {
  // Remueve emojis y caracteres especiales del inicio
  return title.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+/gu, '').trim();
}

export default function NotificacionesPage() {
  const { notifications, unreadCount, isLoading, markAsRead } = useNotifications();
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleMarkAsRead = async (notificationId: string) => {
    setProcessingId(notificationId);
    try {
      await markNotificationReadAction(notificationId);
      markAsRead(notificationId);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    } finally {
      setProcessingId(null);
    }
  };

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
                    <p className="font-semibold text-xs text-slate-900">
                      {cleanTitle(notif.title)}
                    </p>
                    <p className="text-xs text-slate-700 mt-1">{notif.message}</p>
                    <p className="text-xs text-slate-500 mt-1">{timeText}</p>
                  </div>
                  {/* Action Button */}
                  <div className="flex-shrink-0">
                    {/* Mark as Read Button */}
                    <button
                      onClick={() => handleMarkAsRead(notif.id)}
                      disabled={processingId === notif.id}
                      className="p-1.5 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Marcar como leída"
                    >
                      <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
