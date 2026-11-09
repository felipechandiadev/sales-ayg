'use client';

import { useEffect, useState } from 'react';
// Icons removed per user request
import {
  requestNotificationPermission,
  getNotificationPermission,
  showBrowserNotification,
  playNotificationSound,
} from '@/lib/notifications/browser-notification.util';
import { useToast } from '@/providers/ToastProvider';
import { logger } from '@/shared/utils/logger';

/**
 * Componente: Control de permisos de notificaciones del navegador
 * Permite al usuario solicitar, verificar y gestionar permisos
 */
export function NotificationPermissionsControl() {
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [isCheckingPermission, setIsCheckingPermission] = useState(true);
  const [showNotificationSupport, setShowNotificationSupport] = useState(true);

  // Verificar permisos al cargar
  useEffect(() => {
    if (!('Notification' in window)) {
      setShowNotificationSupport(false);
      setIsCheckingPermission(false);
      return;
    }

    const currentPermission = getNotificationPermission();
    logger.debug('[NotificationPermissions] Current permission on mount:', currentPermission, {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      platform: navigator.platform,
    });
    setPermission(currentPermission);
    setIsCheckingPermission(false);
  }, []);

  // Solicitar permisos
  const handleRequestPermission = async () => {
    try {
      setIsCheckingPermission(true);
      logger.debug('[NotificationPermissions] Requesting permission...');

      const result = await requestNotificationPermission();
      logger.debug('[NotificationPermissions] Permission result:', result);

      setPermission(result);

      if (result === 'granted') {
        logger.debug('[NotificationPermissions] Permission granted, showing test notification');

        // Mostrar notificación de prueba mediante utilidad
        await showBrowserNotification({
          title: 'Notificaciones Habilitadas',
          body: 'Ahora recibirás alertas en tiempo real cuando se creen nuevas ventas',
          icon: '/favicon-192x192.png',
          tag: 'permission-granted',
          requireInteraction: false,
        });
      } else if (result === 'denied') {
        console.warn('[NotificationPermissions] Permission denied by user');
      }
    } catch (error) {
      console.error('[NotificationPermissions] Error requesting permission:', error);
    } finally {
      setIsCheckingPermission(false);
    }
  };

  // Enviar notificación de prueba
  const handleTestNotification = async () => {
    logger.debug('[NotificationPermissions] handleTestNotification called', {
      permission,
      notificationSupported: 'Notification' in window,
      timestamp: new Date().toISOString(),
    });

    if (permission !== 'granted') {
      console.warn('[NotificationPermissions] Permission not granted:', permission);
      alert('Necesitas habilitar notificaciones primero');
      return;
    }

    try {
      logger.debug('[NotificationPermissions] Playing notification sound...');
      // Reproducir sonido primero
      await playNotificationSound();

      logger.debug('[NotificationPermissions] Creating test notification...');

      const notification = await showBrowserNotification({
        title: 'Notificación de Prueba',
        body: 'Este es un ejemplo de cómo verás las alertas de nuevas ventas. Esta notificación se cerrará automáticamente en 7 segundos.',
        icon: '/favicon-192x192.png',
        tag: 'test-notification-' + Date.now(),
        requireInteraction: false,
      });

      if (!notification) {
        console.warn('[NotificationPermissions] Notification was not shown (null returned)');
        alert(
          'La notificación no pudo mostrarse. Verifica que:\n' +
            '1. El navegador tenga permisos en el sistema operativo\n' +
            '2. El navegador esté en primer plano\n' +
            '3. No tengas las notificaciones silenciadas'
        );
        return;
      }

      logger.debug('[NotificationPermissions] Test notification created and displayed successfully');
    } catch (error) {
      console.error('[NotificationPermissions] Error creating notification:', error);
      alert('Error al mostrar notificación: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  if (!showNotificationSupport) {
    return (
      <div className="bg-error-light border border-error rounded-lg p-4">
        <p className="text-sm text-error-dark font-medium">Notificaciones No Soportadas</p>
        <p className="text-xs text-neutral-600">Tu navegador no soporta notificaciones.</p>
      </div>
    );
  }

  if (permission === 'denied') {
    return (
      <div className="bg-warning-light border border-warning rounded-lg p-4">
        <p className="text-sm text-warning-dark font-medium">Notificaciones Deshabilitadas</p>
        <p className="text-xs text-neutral-600">Habilítalas en la configuración del navegador</p>
      </div>
    );
  }

  if (permission === 'granted') {
    return (
      <div className="bg-success-light border border-success rounded-lg p-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-success-dark font-medium">Notificaciones Habilitadas</p>
          <p className="text-xs text-neutral-600">Recibirás alertas en tiempo real</p>
        </div>
        <button
          onClick={handleTestNotification}
          className="px-3 py-1.5 text-xs bg-success text-white rounded hover:bg-success-dark transition-colors flex-shrink-0 font-medium"
          title="Enviar notificación de prueba"
        >
          Probar
        </button>
      </div>
    );
  }

  // Estado: default (sin permisos solicitados)
  return (
    <div className="bg-neutral-light border border-neutral-300 rounded-lg p-4 flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-neutral-900 font-medium">Habilitar Notificaciones</p>
        <p className="text-xs text-neutral-600">Recibe alertas instantáneas de eventos importantes</p>
      </div>
      <button
        onClick={handleRequestPermission}
        disabled={isCheckingPermission}
        className="px-3 py-1 text-xs bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
      >
        {isCheckingPermission ? 'Procesando...' : 'Habilitar'}
      </button>
    </div>
  );
}
