'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';

interface Notification {
  id: number;
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const INITIAL_NOTIFICATIONS: Notification[] = [
  { id: 1, title: 'Venta procesada', message: 'Se registró una nueva venta.', time: '2m', read: false },
  { id: 2, title: 'Cobranza completada', message: 'Pago confirmado en efectivo.', time: '15m', read: false },
  { id: 3, title: 'Rendición pendiente', message: 'Revisa tu rendición del día.', time: '1h', read: true },
];

export default function NotificacionesPage() {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    const unread = notifications.filter((n) => !n.read).length;
    document.title = `${unread > 0 ? `(${unread}) ` : ''}Notificaciones - Seller App`;
  }, [notifications]);

  const markAsRead = (id: number) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return (
    <main className="p-6 space-y-4 pb-32">
      <div className="flex items-center gap-3">
        <Bell className="w-6 h-6 text-blue-600" />
        <h1 className="text-2xl font-bold">Notificaciones</h1>
      </div>

      <div className="space-y-2">
        {notifications.map((notif) => (
          <div key={notif.id} className={`rounded-xl p-4 border ${notif.read ? 'border-slate-200 bg-slate-50' : 'border-blue-200 bg-blue-50'}`}>
            <div className="flex justify-between items-center gap-4">
              <div>
                <p className="font-bold text-slate-800">{notif.title}</p>
                <p className="text-sm text-slate-600">{notif.message}</p>
              </div>
              <span className="text-xs text-slate-500">{notif.time}</span>
            </div>
            {!notif.read && (
              <button onClick={() => markAsRead(notif.id)} className="mt-2 text-xs text-blue-700 font-bold">
                Marcar como leído
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
