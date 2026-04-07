'use client';

import { useState } from 'react';
import { NotificationDropdown } from './NotificationDropdown';

interface NotificationBellProps {
  unreadCount: number;
  isConnected: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  notifications: any[];
}

/**
 * Componente: Icono de campana en TopBar con badge de notificaciones no leídas
 */
export function NotificationBell({
  unreadCount,
  isConnected,
  onMarkAsRead,
  onMarkAllAsRead,
  notifications,
}: NotificationBellProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={() => {
          if (!isConnected) return;
          setIsDropdownOpen(!isDropdownOpen);
        }}
        className={`
          relative p-2 transition-all
          ${isDropdownOpen ? 'text-primary' : 'text-foreground hover:text-secondary'}
          ${!isConnected ? 'opacity-80 text-muted-foreground' : ''}
        `}
        title={isConnected ? 'Notificaciones' : 'Desconectado'}
      >
        {/* Bell Icon - Material Symbols - Filled cuando hay notificaciones */}
        <span 
          className="material-symbols-outlined text-2xl" 
          style={{ fontVariationSettings: unreadCount > 0 ? "'FILL' 1" : "'FILL' 0" }}
          aria-hidden
        >
          {unreadCount > 0 ? 'notifications_active' : 'notifications'}
        </span>

        {/* Badge - Número de notificaciones no leídas */}
        {unreadCount > 0 && (
          <span className="absolute top-1/2 -right-5 transform -translate-y-1/2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-error rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popup */}
      {isDropdownOpen && (
        <>
          {/* Backdrop para cerrar dropdown */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsDropdownOpen(false)}
          />

          {/* Dropdown Content */}
          <NotificationDropdown
            notifications={notifications.slice(0, 10)} // Últimas 10
            unreadCount={unreadCount}
            onMarkAsRead={onMarkAsRead}
            onMarkAllAsRead={onMarkAllAsRead}
          />
        </>
      )}
    </div>
  );
}
