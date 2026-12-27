import {
  applyMarkAllReadTransition,
  applyMarkReadTransition,
  countUnreadNotifications,
  sortNotificationsNewestFirst,
} from '../lib/notification-rules';
import { createSeedMockNotifications } from '../mocks/notifications.mock';
import type {
  MarkAllNotificationsReadResult,
  MarkNotificationReadResult,
  NotificationRecord,
  NotificationsInboxData,
  NotificationUserContext,
} from '../types/notifications.types';

type MockNotificationsBucket = {
  items: NotificationRecord[];
};

const globalStore = globalThis as typeof globalThis & {
  __mockPortalNotificationsStore?: Map<string, MockNotificationsBucket>;
};

function getStore(): Map<string, MockNotificationsBucket> {
  if (!globalStore.__mockPortalNotificationsStore) {
    globalStore.__mockPortalNotificationsStore = new Map();
  }
  return globalStore.__mockPortalNotificationsStore;
}

function getBucketKey(ctx: NotificationUserContext): string {
  return `${ctx.userId}:${ctx.area}:${ctx.gymId ?? 'global'}`;
}

function getOrSeedBucket(ctx: NotificationUserContext): MockNotificationsBucket {
  const store = getStore();
  const key = getBucketKey(ctx);
  let bucket = store.get(key);
  if (!bucket) {
    bucket = {
      items: sortNotificationsNewestFirst(createSeedMockNotifications(ctx)),
    };
    store.set(key, bucket);
  }
  return bucket;
}

/**
 * Service abstraction for user in-app notifications.
 * Currently backed by per-user mock storage; replace these methods with real
 * backend REST / WebSocket calls without changing modal or header UI components.
 */
export async function getUserNotifications(
  ctx: NotificationUserContext
): Promise<NotificationsInboxData> {
  const bucket = getOrSeedBucket(ctx);
  const unreadItems = sortNotificationsNewestFirst(bucket.items)
    .filter((item) => !item.read)
    .map((item) => ({ ...item }));
  return {
    items: unreadItems,
    unreadCount: countUnreadNotifications(unreadItems),
    isMockDemo: true,
  };
}

/**
 * Marks a notification as read and optionally removes it from the active list
 * (used when the user completes a left or right swipe dismissal).
 */
export async function markNotificationAsRead(
  ctx: NotificationUserContext,
  notificationId: string,
  options: { remove?: boolean } = {}
): Promise<MarkNotificationReadResult> {
  const id = notificationId.trim();
  if (!id) {
    return { ok: false, message: 'Invalid notification identifier.' };
  }

  const bucket = getOrSeedBucket(ctx);
  const transition = applyMarkReadTransition(bucket.items, id, options);
  if (!transition.found) {
    return { ok: false, message: 'Notification not found.' };
  }

  bucket.items = transition.nextItems;
  return {
    ok: true,
    notificationId: id,
    removed: Boolean(options.remove),
    unreadCount: transition.unreadCount,
  };
}

/**
 * Marks every notification in the user's current notification list as read.
 */
export async function markAllNotificationsAsRead(
  ctx: NotificationUserContext
): Promise<MarkAllNotificationsReadResult> {
  const bucket = getOrSeedBucket(ctx);
  const transition = applyMarkAllReadTransition(bucket.items);
  bucket.items = transition.nextItems;
  return {
    ok: true,
    unreadCount: transition.unreadCount,
  };
}

/** Clears mock state across users (for automated tests). */
export function resetMockNotificationsStore(): void {
  getStore().clear();
}
