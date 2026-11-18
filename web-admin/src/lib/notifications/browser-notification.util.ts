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
  /** Ruta de la app que se abre al tocar la notificación. */
  url?: string;
}

/**
 * Mostrar notificación del navegador
 * Usa Notification API directamente en el cliente
 */
export async function showBrowserNotification(options: NotificationOptions): Promise<boolean> {
  try {
    // Verificar soporte
    if (!('Notification' in window)) {
      console.warn('[NotificationUtil] Notification API not supported');
      return false;
    }

    const { title, body = '', icon, badge, tag, requireInteraction = false, url } = options;

    logger.debug('[NotificationUtil] Showing notification:', {
      title,
      body,
      permission: Notification.permission,
      timestamp: new Date().toISOString(),
    });

    // Verificar permisos
    if (Notification.permission !== 'granted') {
      console.warn('[NotificationUtil] Permission not granted:', Notification.permission);
      return false;
    }

    const notificationInit = {
      body,
      icon: icon || '/icons/icon-192x192.png',
      badge: badge || '/icons/icon-96x96.png',
      tag: tag || 'default',
      requireInteraction,
      data: { url: url || '/admin/notifications' },
    };

    // Preferido: mostrarla desde el Service Worker. Es lo único que funciona en móviles (Android
    // lanza "Illegal constructor" con `new Notification`) y en una PWA instalada.
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (registration?.active) {
      await registration.showNotification(title, notificationInit);

      // Cerrar después de 7 segundos si no es interactiva
      if (!requireInteraction) {
        setTimeout(async () => {
          const shown = await registration.getNotifications({ tag: notificationInit.tag });
          shown.forEach((n) => n.close());
        }, 7000);
      }
      return true;
    }

    // Respaldo (escritorio, o aún sin Service Worker activo): API directa.
    const notification = new Notification(title, notificationInit);

    // Cerrar después de 7 segundos si no es interactiva
    if (!requireInteraction) {
      setTimeout(() => notification.close(), 7000);
    }

    notification.addEventListener('click', () => {
      window.focus();
      if (url) window.location.assign(url);
    });
    notification.addEventListener('error', (error) => {
      console.error('[NotificationUtil] Notification error:', error);
    });

    return true;
  } catch (error) {
    console.error('[NotificationUtil] Error showing notification:', error);
    return false;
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
