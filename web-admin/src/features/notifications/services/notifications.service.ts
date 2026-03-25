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
  async getNotifications(params?: NotificationsQueryParams): Promise<NotificationsResponse> {
    try {
      const queryString = new URLSearchParams();
      if (params?.page) queryString.append('page', params.page.toString());
      if (params?.limit) queryString.append('limit', params.limit.toString());
      if (params?.isRead !== undefined) queryString.append('isRead', params.isRead.toString());
      if (params?.type) queryString.append('type', params.type);
      if (params?.priority) queryString.append('priority', params.priority);

      const url = queryString.toString()
        ? `${NOTIFICATIONS_ENDPOINT}?${queryString}`
        : NOTIFICATIONS_ENDPOINT;

      // Obtener token del session (se asume disponible en context o session)
      const response = await fetch(`${API_BASE}${url}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Authorization header se agrega dinámicamente desde el hook
        },
        credentials: 'include', // Para cookies si las hay
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  },

  /**
   * Obtener notificaciones no leídas (count)
   */
  async getUnreadCount(): Promise<{ unreadCount: number }> {
    try {
      const response = await fetch(`${API_BASE}${NOTIFICATIONS_ENDPOINT}/unread-count`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error fetching unread count:', error);
      throw error;
    }
  },

  /**
   * Marcar una notificación como leída
   */
  async markAsRead(notificationId: string): Promise<Notification> {
    try {
      const response = await fetch(
        `${API_BASE}${NOTIFICATIONS_ENDPOINT}/${notificationId}/read`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  },

  /**
   * Marcar todas las notificaciones como leídas
   */
  async markAllAsRead(): Promise<{ updated: number }> {
    try {
      const response = await fetch(
        `${API_BASE}${NOTIFICATIONS_ENDPOINT}/mark-all-read`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  },

  /**
   * Eliminar una notificación
   */
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE}${NOTIFICATIONS_ENDPOINT}/${notificationId}`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  },
};
