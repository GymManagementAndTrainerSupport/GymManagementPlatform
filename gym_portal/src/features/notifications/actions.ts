'use server';

import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './services/notifications.service';
import type {
  MarkAllNotificationsReadResult,
  MarkNotificationReadResult,
} from './types/notifications.types';

function cleanStr(value: unknown, max = 96): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

async function notificationContext(rawLocale: unknown, area: Area) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, area);
  return {
    userId: session.user.id,
    area,
    gymId: session.gym?.id ?? null,
  };
}

export async function markNotificationReadAction(args: {
  locale: string;
  area: Area;
  notificationId: string;
  remove?: boolean;
}): Promise<MarkNotificationReadResult> {
  try {
    const ctx = await notificationContext(args.locale, args.area);
    return await markNotificationAsRead(ctx, cleanStr(args.notificationId), {
      remove: Boolean(args.remove),
    });
  } catch {
    return { ok: false, message: 'Unable to update notification right now.' };
  }
}

export async function markAllNotificationsReadAction(args: {
  locale: string;
  area: Area;
}): Promise<MarkAllNotificationsReadResult> {
  try {
    const ctx = await notificationContext(args.locale, args.area);
    return await markAllNotificationsAsRead(ctx);
  } catch {
    return { ok: false, message: 'Unable to mark notifications as read right now.' };
  }
}
