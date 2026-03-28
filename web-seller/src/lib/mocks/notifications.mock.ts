export interface Notification {
  id: number;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  type?: 'info' | 'warning' | 'success' | 'error';
}

export const NOTIFICATIONS_MOCK: Notification[] = [
  {
    id: 1,
    title: 'Venta Activada',
    desc: 'Admin activó FA #2024-08',
    time: '10m',
    read: false,
    type: 'success',
  },
  {
    id: 2,
    title: 'Venta Activada',
    desc: 'Admin activó FA #2024-09',
    time: '1h',
    read: false,
    type: 'success',
  },
];
