import type { Area } from '@/shared/lib/rbac';

export type NotificationCategory =
  | 'membership'
  | 'appointment'
  | 'message'
  | 'training'
  | 'billing'
  | 'system';

export type NotificationSeverity = 'info' | 'warning' | 'success';

export type NotificationDetailItem = {
  label: string;
  value: string;
};

export type NotificationRecord = {
  id: string;
  userId: string;
  area: Area;
  gymId: string | null;
  title: string;
  preview: string;
  fullMessage: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  createdAt: string;
  read: boolean;
  sourceLabel?: string;
  details?: NotificationDetailItem[];
  actionHref?: string;
  actionLabel?: string;
};

export type NotificationUserContext = {
  userId: string;
  area: Area;
  gymId: string | null;
};

export type NotificationsInboxData = {
  items: NotificationRecord[];
  unreadCount: number;
  isMockDemo: boolean;
};

export type MarkNotificationReadResult =
  | { ok: true; notificationId: string; removed: boolean; unreadCount: number }
  | { ok: false; message: string };

export type MarkAllNotificationsReadResult =
  | { ok: true; unreadCount: number }
  | { ok: false; message: string };
