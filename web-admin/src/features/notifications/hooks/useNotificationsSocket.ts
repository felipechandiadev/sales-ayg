'use client';

import { PUBLIC_API_URL } from '@/lib/api/config';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { io, Socket } from 'socket.io-client';
import type {
  Notification,
  WebSocketNotificationPayload,
  WebSocketUnreadCountPayload,
  NotificationsState,
} from '../types/notification.types';
import { NotificationType } from '../types/notification.types';
import { getUnreadNotificationsAction } from '../actions/get-unread-notifications.action';
import { notificationsService } from '../services/notifications.service';
import { showBrowserNotification } from '@/lib/notifications/browser-notification.util';
import { logger } from '@/shared/utils/logger';

const SOCKET_URL = PUBLIC_API_URL; // Backend WebSocket URL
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

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioAllowedRef = useRef(false);

  const ensureAudioContext = async (): Promise<AudioContext | null> => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) {
        return null;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }

      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      audioAllowedRef.current = true;
      return audioContextRef.current;
    } catch (error) {
      console.warn('[Notifications WebSocket] Audio context not allowed yet', error);
      return null;
    }
  };

  useEffect(() => {
    const resumeAudioOnGesture = async () => {
      await ensureAudioContext();
    };

    window.addEventListener('click', resumeAudioOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', resumeAudioOnGesture, { once: true, passive: true });

    return () => {
      window.removeEventListener('click', resumeAudioOnGesture);
      window.removeEventListener('keydown', resumeAudioOnGesture);
    };
  }, []);

  const playNotificationSound = async () => {
    if (!audioAllowedRef.current) {
      await ensureAudioContext();
    }

    if (!audioAllowedRef.current || !audioContextRef.current) {
      return;
    }

    try {
      const audioCtx = audioContextRef.current;
      const gainNode = audioCtx.createGain();
      gainNode.connect(audioCtx.destination);

      // Primer oscilador: nota principal (más intensa)
      const oscillator1 = audioCtx.createOscillator();
      oscillator1.type = 'square'; // Onda cuadrada para sonido más duro
      oscillator1.frequency.setValueAtTime(880, audioCtx.currentTime);
      oscillator1.connect(gainNode);

      // Segundo oscilador: frecuencia baja para más cuerpo
      const oscillator2 = audioCtx.createOscillator();
      oscillator2.type = 'sine';
      oscillator2.frequency.setValueAtTime(220, audioCtx.currentTime);
      oscillator2.connect(gainNode);

      // Control de ganancia: más intenso
      gainNode.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + 0.02); // 0.13 → 0.25
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.22);

      oscillator1.start();
      oscillator2.start();
      oscillator1.stop(audioCtx.currentTime + 0.22);
      oscillator2.stop(audioCtx.currentTime + 0.22);

      oscillator1.onended = () => {
        gainNode.disconnect();
        oscillator1.disconnect();
        oscillator2.disconnect();
      };
    } catch (error) {
      console.warn('[Notifications WebSocket] Sound playback failed', error);
    }
  };

  /**
   * Conectar al WebSocket
   */
  const connect = useCallback(() => {
    const accessToken = (session?.user as any)?.accessToken;
    logger.debug('[🔔 Notifications] Connect attempt:', {
      sessionExists: !!session,
      userExists: !!session?.user,
      tokenExists: !!accessToken,
      tokenPreview: accessToken ? accessToken.substring(0, 50) + '...' : 'N/A',
      tokenLength: accessToken ? accessToken.length : 0,
      fullSession: JSON.stringify(session?.user, null, 2),
    });
    
    if (!session?.user || !accessToken) {
      console.warn('[🔴 Notifications] Cannot connect - missing session or token', {
        sessionUser: session?.user,
        accessToken: accessToken ? 'exists' : 'missing',
      });
      return;
    }

    // Evitar múltiples conexiones
    if (socketRef.current?.connected) {
      logger.debug('[🔔 Notifications] Already connected, skipping');
      return;
    }

    // Cargar notificaciones iniciales desde server action
    (async () => {
      try {
        logger.debug('[🔔 Notifications] Loading initial unread notifications via server action...');
        const unreadNotifications = await getUnreadNotificationsAction();
        const unreadCount = unreadNotifications.filter((n) => !n.isRead).length;
        
        setState((prev) => ({
          ...prev,
          notifications: unreadNotifications,
          unreadCount,
        }));
        
        logger.debug('[✅ Notifications] Loaded', unreadNotifications.length, 'unread notifications');
      } catch (error) {
        console.error('[❌ Notifications] Error loading initial notifications:', error);
      }
    })();

    try {
      socketRef.current = io(SOCKET_URL + SOCKET_NAMESPACE, {
        auth: {
          token: accessToken,
        },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      });

      /**
       * Evento: Conexión establecida
       */
      socketRef.current.on('connect', () => {
        logger.debug('[Notifications WebSocket] Connected');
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
        logger.debug('[Notifications WebSocket] New notification:', payload.notification);

        if (payload.notification.type === NotificationType.SALE_ORDER_CREATED) {
          playNotificationSound();
          
          // Mostrar notificación del navegador si está permitida
          showBrowserNotification({
            title: 'Nueva Nota de Venta',
            body: payload.notification.message,
            icon: '/favicon-192x192.png',
            tag: `sale-order-${payload.notification.id}`,
            requireInteraction: false,
          }).catch((error) => {
            console.warn('[Notifications WebSocket] Error showing browser notification:', error);
          });
        }

        setState((prev) => {
          // Evitar duplicados: no agregar si ya existe la notificación
          const notificationExists = prev.notifications.some(
            (n) => n.id === payload.notification.id
          );

          if (notificationExists) {
            logger.debug('[Notifications WebSocket] Notification already exists, skipping duplicate');
            return prev;
          }

          return {
            ...prev,
            notifications: [payload.notification, ...prev.notifications],
            unreadCount: prev.unreadCount + 1,
          };
        });
      });

      /**
       * Evento: Count de no leídas actualizado
       */
      socketRef.current.on(
        'notifications:unread-count',
        (payload: WebSocketUnreadCountPayload) => {
          logger.debug('[Notifications WebSocket] Unread count:', payload.unreadCount);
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
        logger.debug('[Notifications WebSocket] Marked as read:', notificationId);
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
      socketRef.current.on('connect_error', (error: any) => {
        console.error('[Notifications WebSocket] connect_error:', error);
        setState((prev) => ({
          ...prev,
          error: error?.message || 'Error de conexión con WebSocket',
          isConnected: false,
        }));
      });

      socketRef.current.on('reconnect_attempt', (attempt: number) => {
        logger.debug('[Notifications WebSocket] Reconnect attempt', attempt);
      });

      socketRef.current.on('reconnect_failed', () => {
        console.error('[Notifications WebSocket] Reconnect failed');
        setState((prev) => ({
          ...prev,
          error: 'No se pudo reconectar al servidor de notificaciones',
          isConnected: false,
        }));
      });

      socketRef.current.on('reconnect_error', (error: any) => {
        console.error('[Notifications WebSocket] Reconnect error:', error);
      });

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
      socketRef.current.on('disconnect', (reason: string) => {
        logger.debug('[Notifications WebSocket] Disconnected', reason);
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
  const markAsRead = useCallback(async (notificationId: string) => {
    const accessToken = (session?.user as any)?.accessToken;
    
    // Intentar primero por WebSocket
    if (socketRef.current?.connected) {
      socketRef.current.emit('notification:mark-read', { notificationId });
    } else if (accessToken) {
      // Fallback: usar API directamente si el WebSocket no está conectado
      try {
        await notificationsService.markAsRead(notificationId, accessToken);
        // Actualizar estado local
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
      } catch (error) {
        console.error('[Notifications WebSocket] Error marking as read:', error);
      }
    }
  }, [session]);

  /**
   * Emitir evento para marcar todas como leídas
   */
  const markAllAsRead = useCallback(async () => {
    const accessToken = (session?.user as any)?.accessToken;
    
    // Intentar primero por WebSocket
    if (socketRef.current?.connected) {
      socketRef.current.emit('notifications:mark-all-read');
    } else if (accessToken) {
      // Fallback: usar API directamente si el WebSocket no está conectado
      try {
        await notificationsService.markAllAsRead(accessToken);
        // Actualizar estado local
        setState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
          unreadCount: 0,
        }));
      } catch (error) {
        console.error('[Notifications WebSocket] Error marking all as read:', error);
      }
    }
  }, [session]);

  /**
   * Actualizar notificaciones locales (desde React Query o fetch manual)
   * Deduplica notificaciones por ID, manteniendo la primera ocurrencia
   */
  const setNotifications = useCallback((notifications: Notification[]) => {
    const unreadCount = notifications.filter((notification) => !notification.isRead).length;

    // Deduplicar por ID usando Set
    const seenIds = new Set<string>();
    const deduplicatedNotifications = notifications.filter((n) => {
      if (seenIds.has(n.id)) {
        return false;
      }
      seenIds.add(n.id);
      return true;
    });

    setState((prev) => ({
      ...prev,
      notifications: deduplicatedNotifications,
      unreadCount,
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
