'use server';

import { getSession } from '@/lib/auth/get-session';
import { notificationsService } from '../services/notifications.service';
import type { Notification } from '../types/notification.types';
import { logger } from '@/shared/utils/logger';

/**
 * Server Action: Obtener notificaciones no leídas
 * 
 * Encapsula la llamada al backend para cargar notificaciones iniciales
 * Solo puede ser llamado desde el servidor o desde server components
 */
export async function getUnreadNotificationsAction(): Promise<Notification[]> {
  try {
    // Get session to verify user is authenticated
    const session = await getSession();
    if (!session?.user?.accessToken) {
      console.warn('[getUnreadNotificationsAction] No authenticated session');
      return [];
    }

    logger.debug('[getUnreadNotificationsAction] Loading unread notifications for user:', {
      userId: session.user.id,
      hasToken: !!session.user.accessToken,
    });

    // Call service with server-side token
    const notifications = await notificationsService.getUnread(session.user.accessToken);
    
    logger.debug('[getUnreadNotificationsAction] Loaded', notifications.length, 'unread notifications');
    return notifications;
  } catch (error) {
    console.error('[getUnreadNotificationsAction] Error loading unread notifications:', error);
    return [];
  }
}
