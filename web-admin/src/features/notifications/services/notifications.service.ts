import { apiClient } from '@/lib/api/client';
import type {
  Notification,
  NotificationsResponse,
  NotificationsQueryParams,
} from '../types/notification.types';

const API_BASE = 'http://localhost:3020'; // Backend URL

const NOTIFICATIONS_ENDPOINT = '/notifications';

export const notificationsService = {
  /**
   * Obtener lista de notificaciones con paginación
   */
  async getNotifications(
    params?: NotificationsQueryParams,
    token?: string
  ): Promise<NotificationsResponse> {
    const queryString = new URLSearchParams();
    if (params?.page) queryString.append('page', params.page.toString());
    if (params?.limit) queryString.append('limit', params.limit.toString());
    if (params?.isRead !== undefined) queryString.append('isRead', params.isRead.toString());
    if (params?.type) queryString.append('type', params.type);
    if (params?.priority) queryString.append('priority', params.priority);

    const url = queryString.toString()
      ? `${NOTIFICATIONS_ENDPOINT}?${queryString}`
      : NOTIFICATIONS_ENDPOINT;

    return apiClient.get<NotificationsResponse>(url, token);
  },

  /**
   * Obtener notificaciones no leídas
   */
  async getUnread(token?: string): Promise<Notification[]> {
    try {
      const response = await apiClient.get<Notification[] | { data: Notification[] }>(
        `${NOTIFICATIONS_ENDPOINT}/unread`,
        token
      );
      return Array.isArray(response) ? response : (response.data || []);
    } catch (error) {
      console.error('[Notifications Service] Error fetching unread:', error);
      return [];
    }
  },

  /**
   * Obtener notificaciones no leídas (count)
   */
  async getUnreadCount(token?: string): Promise<{ unreadCount: number }> {
    return apiClient.get<{ unreadCount: number }>(
      `${NOTIFICATIONS_ENDPOINT}/unread-count`,
      token
    );
  },

  /**
   * Marcar una notificación como leída
   */
  async markAsRead(notificationId: string, token?: string): Promise<Notification> {
    return apiClient.post<Notification>(
      `${NOTIFICATIONS_ENDPOINT}/${notificationId}/read`,
      {},
      token
    );
  },

  /**
   * Marcar todas las notificaciones como leídas
   */
  async markAllAsRead(token?: string): Promise<{ updated: number }> {
    return apiClient.post<{ updated: number }>(
      `${NOTIFICATIONS_ENDPOINT}/mark-all-read`,
      {},
      token
    );
  },

  /**
   * Eliminar una notificación
   */
  async deleteNotification(notificationId: string, token?: string): Promise<void> {
    await apiClient.delete<void>(
      `${NOTIFICATIONS_ENDPOINT}/${notificationId}`,
      token
    );
  },
};
