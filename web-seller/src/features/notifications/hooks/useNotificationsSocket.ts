'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { io, Socket } from 'socket.io-client';
import type {
  Notification,
  WebSocketNotificationPayload,
  NotificationsState,
} from '../types/notification.types';
import { getUnreadNotificationsAction } from '../actions/get-unread-notifications.action';
import { notificationsService } from '../services/notifications.service';
import { logger } from '@/shared/utils/logger';

const SOCKET_URL = 'http://localhost:3020'; // Backend WebSocket URL
const SOCKET_NAMESPACE = '/notifications';

/**
 * Hook para conectar al WebSocket de notificaciones
 * Carga notificaciones iniciales del API y mantiene estado en tiempo real
 */
export function useNotificationsSocket() {
  const { data: session } = useSession();
  const socketRef = useRef<Socket | null>(null);

  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    unreadCount: 0,
    isLoading: true,
    isConnected: false,
    error: null,
  });

  // Cargar notificaciones iniciales desde server action
  const loadInitialNotifications = async () => {
    try {
      logger.debug('[🔔 Notifications Seller] Loading initial notifications via server action');
      
      setState(prev => ({ ...prev, isLoading: true }));
      const unreadNotifications = await getUnreadNotificationsAction();
      const unreadCount = unreadNotifications.filter(n => !n.isRead).length;
      
      logger.debug('[✅ Notifications Seller] Loaded', unreadNotifications.length, 'unread notifications');
      
      setState(prev => ({
        ...prev,
        notifications: unreadNotifications,
        unreadCount,
        isLoading: false,
      }));
    } catch (error) {
      console.error('[❌ Notifications Seller] Error loading initial notifications:', {
        error,
      });
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Error cargando notificaciones',
      }));
    }
  };

  // Conectar a WebSocket
  useEffect(() => {
    const token = session?.user?.accessToken;
    logger.debug('[🔔 Notifications Seller] useEffect hook triggered:', {
      sessionExists: !!session,
      userExists: !!session?.user,
      tokenExists: !!token,
    });
    
    if (!session?.user) {
      console.warn('[⚠️  Notifications Seller] No session available yet, skipping initialization');
      return;
    }

    // Cargar notificaciones iniciales (el server action manejará el token)
    loadInitialNotifications();

    // Conectar a WebSocket
    logger.debug('[🔔 Notifications Seller] Conectando a WebSocket...');
    socketRef.current = io(`${SOCKET_URL}${SOCKET_NAMESPACE}`, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      auth: {
        token,
      },
    });

    socketRef.current.on('connect', () => {
      logger.debug('[Notifications WebSocket] Conectado al servidor');
      setState(prev => ({ ...prev, isConnected: true, error: null }));
    });

    socketRef.current.on('disconnect', () => {
      logger.debug('[Notifications WebSocket] Desconectado del servidor');
      setState(prev => ({ ...prev, isConnected: false }));
    });

    // Escuchar nuevas notificaciones
    socketRef.current.on('notification:new', (payload: WebSocketNotificationPayload) => {
      logger.debug('[Notifications WebSocket] Nueva notificación:', payload);
      setState(prev => ({
        ...prev,
        notifications: [payload.notification, ...prev.notifications],
        unreadCount: prev.unreadCount + 1,
      }));
    });

    // Escuchar cambios en count de no leídas
    socketRef.current.on('notification:unread-count', (payload: { count: number }) => {
      logger.debug('[Notifications WebSocket] Actualizar count no leídas:', payload.count);
      setState(prev => ({
        ...prev,
        unreadCount: payload.count,
      }));
    });

    socketRef.current.on('error', (error: any) => {
      console.error('[Notifications WebSocket] Error:', error);
      setState(prev => ({
        ...prev,
        error: 'Error en conexión WebSocket',
      }));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [session?.user?.accessToken]);

  const markAsRead = async (notificationId: string) => {
    const token = session?.user?.accessToken;
    if (!token) return;

    try {
      if (socketRef.current?.connected) {
        socketRef.current.emit('notification:mark-read', { notificationId });
      } else {
        // Fallback a API si WebSocket no está disponible
        await notificationsService.markAsRead(notificationId, token);
      }

      // Actualizar estado local
      setState(prev => ({
        ...prev,
        notifications: prev.notifications.map(n =>
          n.id === notificationId ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, prev.unreadCount - 1),
      }));
    } catch (error) {
      console.error('[Notifications Hook] Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    const token = session?.user?.accessToken;
    if (!token) return;

    try {
      if (socketRef.current?.connected) {
        socketRef.current.emit('notification:mark-all-read', {});
      } else {
        // Fallback a API si WebSocket no está disponible
        await notificationsService.markAllAsRead(token);
      }

      // Actualizar estado local
      setState(prev => ({
        ...prev,
        notifications: prev.notifications.map(n => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch (error) {
      console.error('[Notifications Hook] Error marking all as read:', error);
    }
  };

  return {
    ...state,
    markAsRead,
    markAllAsRead,
  };
}
