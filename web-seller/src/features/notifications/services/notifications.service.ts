import { apiClient } from '@/lib/api/client';
import { BACKEND_API_URL } from '@/lib/config';
import type {
  Notification,
  NotificationsResponse,
  NotificationsQueryParams,
} from '../types/notification.types';

const NOTIFICATIONS_ENDPOINT = '/notifications';

export const notificationsService = {
  /**
   * Obtener lista de notificaciones con paginación
   */
  async getNotifications(
    params?: NotificationsQueryParams,
    token?: string
  ): Promise<NotificationsResponse> {
    try {
      const queryString = new URLSearchParams();
      if (params?.page) queryString.append('page', params.page.toString());
      if (params?.limit) queryString.append('limit', params.limit.toString());
      if (params?.isRead !== undefined) queryString.append('isRead', params.isRead.toString());
      if (params?.type) queryString.append('type', params.type);
      if (params?.priority) queryString.append('priority', params.priority);

      const url = queryString.toString()
        ? `${BACKEND_API_URL}${NOTIFICATIONS_ENDPOINT}?${queryString}`
        : `${BACKEND_API_URL}${NOTIFICATIONS_ENDPOINT}`;

      return apiClient.get<NotificationsResponse>(url, token);
    } catch (error) {
      console.error('[Notifications Service] Error fetching notifications:', error);
      throw error;
    }
  },

  /**
   * Obtener notificaciones no leídas
   */
  async getUnread(token?: string): Promise<Notification[]> {
    try {
      const url = `${BACKEND_API_URL}${NOTIFICATIONS_ENDPOINT}/unread`;
      const response = await apiClient.get<Notification[] | { data: Notification[] }>(url, token);
      return Array.isArray(response) ? response : (response.data || []);
    } catch (error) {
      console.error('[Notifications Service] Error fetching unread:', error);
      return [];
    }
  },

  /**
   * Marcar notificación como leída
   */
  async markAsRead(notificationId: string, token?: string): Promise<void> {
    try {
      const url = `${BACKEND_API_URL}${NOTIFICATIONS_ENDPOINT}/${notificationId}/read`;
      await apiClient.post(url, {}, token);
    } catch (error) {
      console.error('[Notifications Service] Error marking as read:', error);
      throw error;
    }
  },

  /**
   * Marcar todas las notificaciones como leídas
   */
  async markAllAsRead(token?: string): Promise<void> {
    try {
      const url = `${BACKEND_API_URL}${NOTIFICATIONS_ENDPOINT}/mark-all-read`;
      await apiClient.post(url, {}, token);
    } catch (error) {
      console.error('[Notifications Service] Error marking all as read:', error);
      throw error;
    }
  },

  /**
   * Eliminar una notificación
   */
  async deleteNotification(notificationId: string, token?: string): Promise<void> {
    try {
      const url = `${BACKEND_API_URL}${NOTIFICATIONS_ENDPOINT}/${notificationId}`;
      await apiClient.delete(url, token);
    } catch (error) {
      console.error('[Notifications Service] Error deleting notification:', error);
      throw error;
    }
  },
};
