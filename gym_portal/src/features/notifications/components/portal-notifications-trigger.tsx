'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import { BellIcon } from '@/shared/ui/icons';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '../actions';
import {
  applyMarkAllReadTransition,
  applyMarkReadTransition,
} from '../lib/notification-rules';
import type {
  NotificationRecord,
  NotificationsInboxData,
} from '../types/notifications.types';
import { NotificationsModal } from './notifications-modal';

/**
 * Portal header notification bell button + unread count badge + vertical Notifications modal.
 */
export function PortalNotificationsTrigger({
  locale,
  area,
  initialData,
}: {
  locale: Locale;
  area: Area;
  initialData: NotificationsInboxData;
}) {
  const [open, setOpen] = useState(false);
  const [syncedInitial, setSyncedInitial] = useState(initialData);
  const [items, setItems] = useState<NotificationRecord[]>(
    initialData.items.filter((item) => !item.read)
  );
  const [unreadCount, setUnreadCount] = useState<number>(initialData.unreadCount);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (syncedInitial !== initialData) {
    setSyncedInitial(initialData);
    const unreadItems = initialData.items.filter((item) => !item.read);
    setItems(unreadItems);
    setUnreadCount(initialData.unreadCount);
  }

  const handleMarkRead = (id: string, remove: boolean) => {
    setErrorMessage(null);
    const previousItems = items;
    const previousUnread = unreadCount;

    const optimistic = applyMarkReadTransition(items, id, { remove });
    if (!optimistic.found) return;

    setItems(optimistic.nextItems);
    setUnreadCount(optimistic.unreadCount);

    startTransition(async () => {
      const result = await markNotificationReadAction({
        locale,
        area,
        notificationId: id,
        remove,
      });

      if (!result.ok) {
        setItems(previousItems);
        setUnreadCount(previousUnread);
        setErrorMessage(result.message);
      } else {
        setUnreadCount(result.unreadCount);
      }
    });
  };

  const handleSwipeDismiss = (id: string) => {
    handleMarkRead(id, true);
  };

  const handleMarkAllRead = () => {
    setErrorMessage(null);
    const previousItems = items;
    const previousUnread = unreadCount;

    applyMarkAllReadTransition(items);
    setItems([]);
    setUnreadCount(0);

    startTransition(async () => {
      const result = await markAllNotificationsReadAction({ locale, area });
      if (!result.ok) {
        setItems(previousItems);
        setUnreadCount(previousUnread);
        setErrorMessage(result.message);
      } else {
        setUnreadCount(result.unreadCount);
      }
    });
  };

  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);
  const buttonLabel =
    unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={buttonLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={buttonLabel}
        className="focus-visible:outline-brand-400 relative grid size-9 place-items-center rounded-md border border-white/15 text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-2"
      >
        <BellIcon className="size-4" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="bg-brand-400 absolute -top-1.5 -right-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full px-1 text-[10px] leading-none font-bold text-black tabular-nums ring-2 ring-black"
          >
            {badgeText}
          </span>
        )}
      </button>

      <NotificationsModal
        open={open}
        locale={locale}
        items={items}
        unreadCount={unreadCount}
        isBusy={isPending}
        errorMessage={errorMessage}
        onClose={() => setOpen(false)}
        onSwipeDismiss={handleSwipeDismiss}
        onMarkAllRead={handleMarkAllRead}
      />
    </>
  );
}
