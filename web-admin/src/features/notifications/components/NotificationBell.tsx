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
          relative p-2 rounded-full transition-all
          ${isDropdownOpen ? 'bg-primary/10 text-primary' : 'bg-background hover:bg-neutral/50 text-foreground'}
          ${!isConnected ? 'opacity-80 bg-neutral/100 text-muted-foreground border border-border' : 'border border-transparent'}
        `}
        title={isConnected ? 'Notificaciones' : 'Desconectado'}
      >
        {/* Bell Icon */}
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Badge - Número de notificaciones no leídas */}
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-error rounded-full min-w-0.5">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {/* Connection indicator */}
        {!isConnected && (
          <span className="absolute bottom-0 right-0 w-2 h-2 bg-warning rounded-full" title="Reconectando..." />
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
