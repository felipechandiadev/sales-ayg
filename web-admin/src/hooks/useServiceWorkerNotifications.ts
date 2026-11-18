'use client';

import { useEffect } from 'react';
import { logger } from '@/shared/utils/logger';

/**
 * Hook que registra el Service Worker y prepara el sistema de notificaciones
 * Debe ejecutarse en el layout raíz
 */
export function useServiceWorkerNotifications() {
  useEffect(() => {
    // Solo en client-side
    if (typeof window === 'undefined') return;

    const initServiceWorker = async () => {
      try {
        // Verificar soporte
        if (!('serviceWorker' in navigator)) {
          console.warn('[SW-Hook] Service Worker no soportado');
          return;
        }

        if (!('Notification' in window)) {
          console.warn('[SW-Hook] Notification API no soportada');
          return;
        }

        // Registrar Service Worker
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        logger.debug('[SW-Hook] Service Worker registrado:', {
          scope: registration.scope,
          active: !!registration.active,
          installing: !!registration.installing,
          waiting: !!registration.waiting,
        });

        // Verificar permisos de notificaciones
        const permission = Notification.permission;
        logger.debug('[SW-Hook] Notification permission:', permission);

        // Escuchar mensajes desde el SW
        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: 'NOTIFICATION_PERMISSION',
            permission,
          });
        }

        // Manejar cuando el SW se activa
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'activated') {
                logger.debug('[SW-Hook] New Service Worker activated');
              }
            });
          }
        });
      } catch (error) {
        // No es un error de la app: hay navegadores incrustados (p. ej. el panel de vista previa de
        // un editor) y contextos no seguros que no permiten service workers. La app sigue funcionando,
        // solo sin instalación como PWA ni modo sin conexión; con console.error saltaba el overlay de Next.
        console.warn('[SW-Hook] No se pudo registrar el Service Worker (la PWA no estará disponible):', error);
      }
    };

    // Ejecutar después de que el DOM esté listo
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initServiceWorker);
    } else {
      initServiceWorker();
    }

    return () => {
      document.removeEventListener('DOMContentLoaded', initServiceWorker);
    };
  }, []);
}
