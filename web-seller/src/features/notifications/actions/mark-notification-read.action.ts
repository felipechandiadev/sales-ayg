'use server';

import { getSession } from '@/lib/auth/get-session';
import { notificationsService } from '../services/notifications.service';

export async function markNotificationReadAction(notificationId: string) {
  try {
    // Get token from session - this runs on server
    const session = await getSession();
    const token = (session?.user as any)?.accessToken;

    if (!token) {
      throw new Error('No authentication token found');
    }

    await notificationsService.markAsRead(notificationId, token);

    return { success: true, message: 'Notification marked as read' };
  } catch (error) {
    console.error('[markNotificationReadAction] Error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to mark notification as read',
    };
  }
}
