'use client';

import { useServiceWorkerNotifications } from '@/hooks/useServiceWorkerNotifications';

/**
 * Componente que inicializa el sistema de notificaciones
 * Debe colocarse en el layout raíz para funcionar correctamente
 */
export function NotificationsInitializer() {
  useServiceWorkerNotifications();
  return null;
}
