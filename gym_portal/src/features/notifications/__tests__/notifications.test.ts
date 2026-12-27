import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyMarkAllReadTransition,
  applyMarkReadTransition,
  evaluatePointerGestureMove,
  evaluateWheelSwipeStep,
  resolveSwipeDismissDirection,
} from '../lib/notification-rules';
import {
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  resetMockNotificationsStore,
} from '../services/notifications.service';

describe('notifications service and swipe rules', () => {
  beforeEach(() => {
    resetMockNotificationsStore();
  });

  it('loads only unread newest-first mock notifications scoped per user, area, and gym', async () => {
    const memberCtx = { userId: 'demo-user-member', area: 'member' as const, gymId: 'mock-gym-a' };
    const trainerCtx = {
      userId: 'demo-user-trainer',
      area: 'trainer' as const,
      gymId: 'mock-gym-a',
    };

    const memberInbox = await getUserNotifications(memberCtx);
    const trainerInbox = await getUserNotifications(trainerCtx);

    expect(memberInbox.items.length).toBeGreaterThan(2);
    expect(memberInbox.unreadCount).toBe(memberInbox.items.length);
    expect(trainerInbox.items.length).toBeGreaterThan(1);
    expect(memberInbox.items.every((n) => n.area === 'member' && !n.read)).toBe(true);
    expect(trainerInbox.items.every((n) => n.area === 'trainer' && !n.read)).toBe(true);

    const timestamps = memberInbox.items.map((n) => new Date(n.createdAt).getTime());
    for (let i = 1; i < timestamps.length; i += 1) {
      expect(timestamps[i - 1]).toBeGreaterThanOrEqual(timestamps[i]!);
    }
  });

  it('excludes notifications from the active bar once marked read', async () => {
    const ctx = { userId: 'demo-user-member', area: 'member' as const, gymId: 'mock-gym-a' };
    const before = await getUserNotifications(ctx);
    const firstUnread = before.items[0];
    expect(firstUnread).toBeDefined();

    const result = await markNotificationAsRead(ctx, firstUnread!.id, { remove: false });
    expect(result).toMatchObject({
      ok: true,
      notificationId: firstUnread!.id,
      removed: false,
      unreadCount: before.unreadCount - 1,
    });

    const after = await getUserNotifications(ctx);
    expect(after.items).toHaveLength(before.items.length - 1);
    expect(after.items.some((item) => item.id === firstUnread!.id)).toBe(false);
    expect(after.unreadCount).toBe(before.unreadCount - 1);
  });

  it('marks as read, removes from current list, and updates unread count on swipe dismissal', async () => {
    const ctx = { userId: 'demo-user-member', area: 'member' as const, gymId: 'mock-gym-a' };
    const before = await getUserNotifications(ctx);
    const targetUnread = before.items[0]!;

    const result = await markNotificationAsRead(ctx, targetUnread.id, { remove: true });
    expect(result).toMatchObject({
      ok: true,
      notificationId: targetUnread.id,
      removed: true,
      unreadCount: before.unreadCount - 1,
    });

    const after = await getUserNotifications(ctx);
    expect(after.items).toHaveLength(before.items.length - 1);
    expect(after.items.some((item) => item.id === targetUnread.id)).toBe(false);
    expect(after.unreadCount).toBe(before.unreadCount - 1);
  });

  it('clears the unread notification bar on mark-all-read', async () => {
    const ctx = { userId: 'demo-user-trainer', area: 'trainer' as const, gymId: 'mock-gym-a' };
    const res = await markAllNotificationsAsRead(ctx);
    expect(res).toEqual({ ok: true, unreadCount: 0 });

    const after = await getUserNotifications(ctx);
    expect(after.unreadCount).toBe(0);
    expect(after.items).toHaveLength(0);
  });

  it('keeps tap-to-expand and vertical scrolling safe from accidental swipes while allowing left/right dismiss', () => {
    // Small tap jitter must stay pending (never enters swipe)
    expect(evaluatePointerGestureMove({ dx: 4, dy: 2, isSwiping: false })).toBe('pending');
    expect(evaluatePointerGestureMove({ dx: -3, dy: 5, isSwiping: false })).toBe('pending');

    // Vertical scroll locks as scroll, not swipe
    expect(evaluatePointerGestureMove({ dx: 6, dy: 18, isSwiping: false })).toBe('scroll');

    // Intentional horizontal drag in either direction locks swipe
    expect(evaluatePointerGestureMove({ dx: 16, dy: 3, isSwiping: false })).toBe('swipe');
    expect(evaluatePointerGestureMove({ dx: -16, dy: 3, isSwiping: false })).toBe('swipe');

    // Dismiss direction checks
    expect(resolveSwipeDismissDirection({ offsetX: -100, containerWidth: 340 })).toBe('left');
    expect(resolveSwipeDismissDirection({ offsetX: 100, containerWidth: 340 })).toBe('right');
    expect(resolveSwipeDismissDirection({ offsetX: 40, containerWidth: 340 })).toBeNull();
    expect(
      resolveSwipeDismissDirection({ offsetX: -50, containerWidth: 340, velocityX: -0.7 })
    ).toBe('left');
    expect(resolveSwipeDismissDirection({ offsetX: 50, containerWidth: 340, velocityX: 0.7 })).toBe(
      'right'
    );
  });

  it('handles pure transition helpers cleanly including unknown IDs', async () => {
    const ctx = { userId: 'demo-user-admin', area: 'admin' as const, gymId: null };
    const { items } = await getUserNotifications(ctx);

    const missing = applyMarkReadTransition(items, 'missing-id', { remove: true });
    expect(missing.found).toBe(false);
    expect(missing.nextItems).toHaveLength(items.length);

    const cleared = applyMarkAllReadTransition(items);
    expect(cleared.unreadCount).toBe(0);
  });

  it('supports two-finger trackpad horizontal wheel swipe left/right and suppresses inertia cooldown', () => {
    // Vertical two-finger scroll is ignored so list scrolling works normally
    const vertical = evaluateWheelSwipeStep({
      deltaX: 3,
      deltaY: 28,
      currentOffsetX: 0,
      nowMs: 1000,
      lastDismissAtMs: 0,
    });
    expect(vertical.handled).toBe(false);

    // Two-finger swipe left (deltaX > 0) accumulates left offset and dismisses at threshold
    const leftStep1 = evaluateWheelSwipeStep({
      deltaX: 45,
      deltaY: 2,
      currentOffsetX: 0,
      nowMs: 1000,
      lastDismissAtMs: 0,
    });
    expect(leftStep1).toMatchObject({ handled: true, nextOffsetX: -45, dismissDirection: null });

    const leftStep2 = evaluateWheelSwipeStep({
      deltaX: 40,
      deltaY: 1,
      currentOffsetX: leftStep1.nextOffsetX,
      nowMs: 1020,
      lastDismissAtMs: 0,
    });
    expect(leftStep2).toMatchObject({ handled: true, dismissDirection: 'left' });

    // Inertia event immediately after dismissal is absorbed during cooldown
    const inertia = evaluateWheelSwipeStep({
      deltaX: 90,
      deltaY: 0,
      currentOffsetX: 0,
      nowMs: 1120,
      lastDismissAtMs: 1020,
    });
    expect(inertia).toMatchObject({ handled: true, nextOffsetX: 0, dismissDirection: null });

    // Two-finger swipe right (deltaX < 0) dismisses right after cooldown
    const rightStep = evaluateWheelSwipeStep({
      deltaX: -85,
      deltaY: 0,
      currentOffsetX: 0,
      nowMs: 2000,
      lastDismissAtMs: 1020,
    });
    expect(rightStep).toMatchObject({ handled: true, dismissDirection: 'right' });
  });
});
