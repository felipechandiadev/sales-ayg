'use client';

import { useState } from 'react';
import { useNotifications } from '@/features/notifications/context/useNotifications';
import { NotificationDropdown } from './NotificationDropdown';

/**
 * Badge con contador de notificaciones no leídas
 * Abre un dropdown con las notificaciones sin leer al hacer click
 * 
 * @example
 * <NotificationBadge />
 */
export function NotificationBadge() {
  const { unreadCount, isConnected } = useNotifications();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  return (
    <div className="relative">
      {/* Botón con icono de notificación */}
      <button
        onClick={toggleDropdown}
        className="relative flex items-center justify-center w-10 h-10 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-400"
        title="Notificaciones"
        aria-label="Abrir notificaciones"
      >
        <span className="text-xl">🔔</span>
      </button>

      {/* Badge con contador */}
      {unreadCount > 0 && (
        <div className="absolute top-0 right-0 min-w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
          {unreadCount > 99 ? '99+' : unreadCount}
        </div>
      )}

      {/* Indicador de conexión */}
      {!isConnected && (
        <div
          className="absolute bottom-0 right-0 w-3 h-3 bg-yellow-400 rounded-full border border-white animate-pulse"
          title="Reconectando..."
        />
      )}

      {/* Dropdown de notificaciones */}
      <NotificationDropdown isOpen={isDropdownOpen} onClose={() => setIsDropdownOpen(false)} />
    </div>
  );
}
