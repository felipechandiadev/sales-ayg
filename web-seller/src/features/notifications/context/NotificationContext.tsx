'use client';

import { createContext, ReactNode } from 'react';
import type { Notification, NotificationsState } from '../types/notification.types';

export interface NotificationsContextType extends NotificationsState {
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export interface NotificationProviderProps {
  children: ReactNode;
}
