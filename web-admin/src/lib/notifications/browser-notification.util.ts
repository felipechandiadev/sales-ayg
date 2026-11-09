import { logger } from '@/shared/utils/logger';
/**
 * Utilidad para mostrar notificaciones del navegador
 * Maneja permisosología y proporciona fallback si falla
 */

export interface NotificationOptions {
  title: string;
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
}

/**
 * Mostrar notificación del navegador
 * Usa Notification API directamente en el cliente
 */
export async function showBrowserNotification(options: NotificationOptions): Promise<Notification | null> {
  try {
    // Verificar soporte
    if (!('Notification' in window)) {
      console.warn('[NotificationUtil] Notification API not supported');
      return null;
    }

    const { title, body = '', icon, badge, tag, requireInteraction = false } = options;

    logger.debug('[NotificationUtil] Showing notification:', {
      title,
      body,
      permission: Notification.permission,
      timestamp: new Date().toISOString(),
    });

    // Verificar permisos
    if (Notification.permission !== 'granted') {
      console.warn('[NotificationUtil] Permission not granted:', Notification.permission);
      return null;
    }

    // Crear y mostrar notificación
    const notificationInit = {
      body,
      icon: icon || '/notification-icon.svg',
      badge: badge || '/notification-badge.svg',
      tag: tag || 'default',
      requireInteraction,
    };

    const notification = new Notification(title, notificationInit);

    logger.debug('[NotificationUtil] Notification created:', {
      title: notification.title,
      tag: notification.tag,
      timestamp: new Date().toISOString(),
    });

    // Cerrar después de 7 segundos si no es interactiva
    if (!requireInteraction) {
      setTimeout(() => {
        notification.close();
      }, 7000);
    }

    // Eventos
    notification.addEventListener('click', () => {
      logger.debug('[NotificationUtil] Notification clicked');
      if (typeof window !== 'undefined' && 'focus' in window) {
        window.focus();
      }
    });

    notification.addEventListener('close', () => {
      logger.debug('[NotificationUtil] Notification closed');
    });

    notification.addEventListener('error', (error) => {
      console.error('[NotificationUtil] Notification error:', error);
    });

    notification.addEventListener('show', () => {
      logger.debug('[NotificationUtil] Notification shown to user');
    });

    return notification;
  } catch (error) {
    console.error('[NotificationUtil] Error showing notification:', error);
    return null;
  }
}

/**
 * Solicitar permisos para notificaciones
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    if (!('Notification' in window)) {
      console.warn('[NotificationUtil] Notification API not supported');
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      logger.debug('[NotificationUtil] Permission already granted');
      return 'granted';
    }

    if (Notification.permission === 'denied') {
      logger.debug('[NotificationUtil] Permission already denied');
      return 'denied';
    }

    logger.debug('[NotificationUtil] Requesting permission...');
    const permission = await Notification.requestPermission();

    logger.debug('[NotificationUtil] Permission result:', permission, {
      timestamp: new Date().toISOString(),
    });

    return permission;
  } catch (error) {
    console.error('[NotificationUtil] Error requesting permission:', error);
    return 'denied';
  }
}

/**
 * Obtener estado actual de permisos
 */
export function getNotificationPermission(): NotificationPermission | null {
  if (!('Notification' in window)) {
    return null;
  }
  return Notification.permission;
}

/**
 * Comprobar si las notificaciones están disponibles y habilitadas
 */
export function canShowNotifications(): boolean {
  if (!('Notification' in window)) {
    return false;
  }
  return Notification.permission === 'granted';
}

/**
 * Reproducir sonido de notificación con Web Audio API
 */
export async function playNotificationSound(): Promise<void> {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) {
      console.warn('[NotificationUtil] AudioContext not supported');
      return;
    }

    const audioCtx = new AudioContext();

    // Permitir reproducción de audio si está suspendido
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    const gainNode = audioCtx.createGain();
    gainNode.connect(audioCtx.destination);

    // Primer oscilador: nota principal
    const oscillator1 = audioCtx.createOscillator();
    oscillator1.type = 'square';
    oscillator1.frequency.setValueAtTime(880, audioCtx.currentTime);
    oscillator1.connect(gainNode);

    // Segundo oscilador: frecuencia baja
    const oscillator2 = audioCtx.createOscillator();
    oscillator2.type = 'sine';
    oscillator2.frequency.setValueAtTime(220, audioCtx.currentTime);
    oscillator2.connect(gainNode);

    // Control de ganancia
    gainNode.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + 0.02);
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

    logger.debug('[NotificationUtil] Notification sound played');
  } catch (error) {
    console.warn('[NotificationUtil] Error playing notification sound:', error);
  }
}
