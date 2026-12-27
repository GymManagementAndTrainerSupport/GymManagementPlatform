import type { NotificationRecord } from '../types/notifications.types';

/** Minimum horizontal pointer movement (px) before a gesture locks as a swipe. */
export const SWIPE_START_THRESHOLD_PX = 10;

/** Minimum horizontal displacement (px) required on a slow release to dismiss. */
export const SWIPE_DISMISS_MIN_PX = 84;

/** Minimum flick velocity (px/ms) combined with shorter displacement to dismiss. */
export const SWIPE_FLICK_MIN_VELOCITY = 0.45;
export const SWIPE_FLICK_MIN_DX = 42;

/** Two-finger trackpad horizontal wheel swipe thresholds. */
export const WHEEL_DISMISS_THRESHOLD_PX = 76;
export const WHEEL_INACTIVITY_RESET_MS = 160;
export const WHEEL_POST_DISMISS_COOLDOWN_MS = 480;

export type PointerGestureDisposition = 'pending' | 'swipe' | 'scroll';
export type SwipeDirection = 'left' | 'right';

export function evaluateWheelSwipeStep({
  deltaX,
  deltaY,
  currentOffsetX,
  nowMs,
  lastDismissAtMs,
}: {
  deltaX: number;
  deltaY: number;
  currentOffsetX: number;
  nowMs: number;
  lastDismissAtMs: number;
}): {
  handled: boolean;
  nextOffsetX: number;
  dismissDirection: SwipeDirection | null;
} {
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);

  if (absX < 1.5 || absX <= absY * 1.25) {
    return { handled: false, nextOffsetX: currentOffsetX, dismissDirection: null };
  }

  // Ignore residual trackpad inertia right after another card was wheel-dismissed.
  if (nowMs - lastDismissAtMs < WHEEL_POST_DISMISS_COOLDOWN_MS) {
    return { handled: true, nextOffsetX: 0, dismissDirection: null };
  }

  const nextOffsetX = Math.max(-180, Math.min(180, currentOffsetX - deltaX));
  const dismissDirection: SwipeDirection | null =
    Math.abs(nextOffsetX) >= WHEEL_DISMISS_THRESHOLD_PX
      ? nextOffsetX < 0
        ? 'left'
        : 'right'
      : null;

  return {
    handled: true,
    nextOffsetX,
    dismissDirection,
  };
}

/**
 * Classifies pointer movement so normal taps (for expanding) and vertical scrolls
 * never accidentally trigger horizontal swipe dismissal.
 */
export function evaluatePointerGestureMove({
  dx,
  dy,
  isSwiping,
}: {
  dx: number;
  dy: number;
  isSwiping: boolean;
}): PointerGestureDisposition {
  if (isSwiping) return 'swipe';

  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (absX < SWIPE_START_THRESHOLD_PX && absY < SWIPE_START_THRESHOLD_PX) {
    return 'pending';
  }

  if (absX >= SWIPE_START_THRESHOLD_PX && absX > absY * 1.2) {
    return 'swipe';
  }

  if (absY >= SWIPE_START_THRESHOLD_PX && absY >= absX) {
    return 'scroll';
  }

  return 'pending';
}

/** Computes the responsive swipe dismissal threshold in pixels. */
export function getSwipeDismissThreshold(containerWidth?: number): number {
  if (!containerWidth || containerWidth <= 0) return SWIPE_DISMISS_MIN_PX;
  return Math.max(72, Math.min(120, Math.round(containerWidth * 0.28)));
}

/**
 * Determines whether releasing a horizontal swipe completes dismissal (left or right).
 * Returns the swipe direction or null if the drag should snap back.
 */
export function resolveSwipeDismissDirection({
  offsetX,
  containerWidth,
  velocityX = 0,
}: {
  offsetX: number;
  containerWidth?: number;
  velocityX?: number;
}): SwipeDirection | null {
  const absOffset = Math.abs(offsetX);
  const threshold = getSwipeDismissThreshold(containerWidth);
  const isFlick =
    absOffset >= SWIPE_FLICK_MIN_DX &&
    Math.abs(velocityX) >= SWIPE_FLICK_MIN_VELOCITY &&
    Math.sign(velocityX) === Math.sign(offsetX);

  if (absOffset >= threshold || isFlick) {
    return offsetX < 0 ? 'left' : 'right';
  }

  return null;
}

/** Returns unread notification count from a list of notifications. */
export function countUnreadNotifications(items: readonly NotificationRecord[]): number {
  let unread = 0;
  for (const item of items) {
    if (!item.read) unread += 1;
  }
  return unread;
}

/** Returns a newest-first copy of notification items. */
export function sortNotificationsNewestFirst(
  items: readonly NotificationRecord[]
): NotificationRecord[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Pure state helper for marking a single notification as read (with optional list removal
 * used by completed left/right swipe actions).
 */
export function applyMarkReadTransition(
  items: readonly NotificationRecord[],
  notificationId: string,
  options: { remove?: boolean } = {}
): {
  nextItems: NotificationRecord[];
  unreadCount: number;
  found: boolean;
} {
  const remove = Boolean(options.remove);
  let found = false;
  const nextItems: NotificationRecord[] = [];

  for (const item of items) {
    if (item.id !== notificationId) {
      nextItems.push(item);
      continue;
    }

    found = true;
    if (!remove) {
      nextItems.push(item.read ? item : { ...item, read: true });
    }
  }

  return {
    nextItems,
    unreadCount: countUnreadNotifications(nextItems),
    found,
  };
}

/** Marks every notification currently in the list as read. */
export function applyMarkAllReadTransition(items: readonly NotificationRecord[]): {
  nextItems: NotificationRecord[];
  unreadCount: number;
} {
  const nextItems = items.map((item) => (item.read ? item : { ...item, read: true }));
  return {
    nextItems,
    unreadCount: 0,
  };
}

/** Formats an ISO timestamp into a compact portal-friendly relative label. */
export function formatRelativeNotificationTime(
  isoDate: string,
  now: Date = new Date()
): string {
  const target = new Date(isoDate);
  const diffMs = now.getTime() - target.getTime();
  if (Number.isNaN(target.getTime())) return '';

  const diffMinutes = Math.max(0, Math.floor(diffMs / 60_000));
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return target.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
