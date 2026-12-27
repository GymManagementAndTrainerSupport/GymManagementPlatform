// Public API of the "notifications" feature.
export { PortalNotificationsTrigger } from './components/portal-notifications-trigger';
export { NotificationsModal } from './components/notifications-modal';
export { NotificationSwipeItem } from './components/notification-swipe-item';
export { getUserNotifications } from './services/notifications.service';
export type {
  MarkAllNotificationsReadResult,
  MarkNotificationReadResult,
  NotificationCategory,
  NotificationDetailItem,
  NotificationRecord,
  NotificationsInboxData,
  NotificationSeverity,
  NotificationUserContext,
} from './types/notifications.types';
