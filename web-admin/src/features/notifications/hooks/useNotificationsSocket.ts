'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { io, Socket } from 'socket.io-client';
import type {
  Notification,
  WebSocketNotificationPayload,
  WebSocketUnreadCountPayload,
  NotificationsState,
} from '../types/notification.types';

const SOCKET_URL = 'http://localhost:3020'; // Backend WebSocket URL
const SOCKET_NAMESPACE = '/notifications';

/**
 * Hook para conectar al WebSocket de notificaciones y mantener estado local
 * Emite eventos en tiempo real y mantiene un caché local de notificaciones
 */
export function useNotificationsSocket() {
  const { data: session } = useSession();
  const socketRef = useRef<Socket | null>(null);

  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    isConnected: false,
    error: null,
  });

  /**
   * Conectar al WebSocket
   */
  const connect = useCallback(() => {
    if (!session?.user) return;

    // Evitar múltiples conexiones
    if (socketRef.current?.connected) {
      return;
    }

    try {
      socketRef.current = io(SOCKET_URL + SOCKET_NAMESPACE, {
        auth: {
          token: (session as any)?.accessToken || '',
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      });

      /**
       * Evento: Conexión establecida
       */
      socketRef.current.on('connect', () => {
        console.log('[Notifications WebSocket] Connected');
        setState((prev) => ({
          ...prev,
          isConnected: true,
          error: null,
        }));
      });

      /**
       * Evento: Nueva notificación recibida
       */
      socketRef.current.on('notification:new', (payload: WebSocketNotificationPayload) => {
        console.log('[Notifications WebSocket] New notification:', payload.notification);
        setState((prev) => ({
          ...prev,
          notifications: [payload.notification, ...prev.notifications],
          unreadCount: prev.unreadCount + 1,
        }));
      });

      /**
       * Evento: Count de no leídas actualizado
       */
      socketRef.current.on(
        'notifications:unread-count',
        (payload: WebSocketUnreadCountPayload) => {
          console.log('[Notifications WebSocket] Unread count:', payload.unreadCount);
          setState((prev) => ({
            ...prev,
            unreadCount: payload.unreadCount,
          }));
        }
      );

      /**
       * Evento: Notificación marcada como leída
       */
      socketRef.current.on('notification:marked-read', (notificationId: string) => {
        console.log('[Notifications WebSocket] Marked as read:', notificationId);
        setState((prev) => {
          const updated = prev.notifications.map((n) =>
            n.id === notificationId ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
          );
          return {
            ...prev,
            notifications: updated,
            unreadCount: Math.max(0, prev.unreadCount - 1),
          };
        });
      });

      /**
       * Evento: Error en WebSocket
       */
      socketRef.current.on('error', (error: any) => {
        console.error('[Notifications WebSocket] Error:', error);
        setState((prev) => ({
          ...prev,
          error: 'Error de conexión con el servidor',
          isConnected: false,
        }));
      });

      /**
       * Evento: Desconexión
       */
      socketRef.current.on('disconnect', () => {
        console.log('[Notifications WebSocket] Disconnected');
        setState((prev) => ({
          ...prev,
          isConnected: false,
        }));
      });
    } catch (error) {
      console.error('[Notifications WebSocket] Connection error:', error);
      setState((prev) => ({
        ...prev,
        error: 'Error al conectar con notificaciones',
      }));
    }
  }, [session]);

  /**
   * Desconectar del WebSocket
   */
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setState((prev) => ({
        ...prev,
        isConnected: false,
      }));
    }
  }, []);

  /**
   * Emitir evento para marcar como leída (al backend)
   */
  const markAsRead = useCallback((notificationId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('notification:mark-read', { notificationId });
    }
  }, []);

  /**
   * Emitir evento para marcar todas como leídas
   */
  const markAllAsRead = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('notifications:mark-all-read');
    }
  }, []);

  /**
   * Actualizar notificaciones locales (desde React Query o fetch manual)
   */
  const setNotifications = useCallback((notifications: Notification[]) => {
    setState((prev) => ({
      ...prev,
      notifications,
    }));
  }, []);

  /**
   * Conectar/desconectar automáticamente basado en sesión
   */
  useEffect(() => {
    if (session?.user) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      // Cleanup no agresivo (mantener conexión viva)
      // Solo desconectar si session realmente se perdió
    };
  }, [session, connect, disconnect]);

  return {
    ...state,
    markAsRead,
    markAllAsRead,
    setNotifications,
    connect,
    disconnect,
    socket: socketRef.current,
  };
}
