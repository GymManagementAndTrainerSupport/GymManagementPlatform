'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { BellIcon, CheckCheckIcon, CloseIcon } from '@/shared/ui/icons';
import type { SwipeDirection } from '../lib/notification-rules';
import type { NotificationRecord } from '../types/notifications.types';
import { NotificationSwipeItem } from './notification-swipe-item';

/**
 * Vertically oriented scrollable Notifications modal shared across portals.
 * Uses native HTML <dialog> matching the vertical modal surface used in Portal workspaces.
 */
export function NotificationsModal({
  open,
  locale,
  items,
  unreadCount,
  isBusy,
  errorMessage,
  onClose,
  onSwipeDismiss,
  onMarkAllRead,
}: {
  open: boolean;
  locale: Locale;
  items: NotificationRecord[];
  unreadCount: number;
  isBusy: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSwipeDismiss: (id: string, direction: SwipeDirection) => void;
  onMarkAllRead: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastWheelDismissAtRef = useRef<number>(0);
  const closeTimerRef = useRef<number | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    document.documentElement.classList.add('overflow-hidden');

    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      document.documentElement.classList.remove('overflow-hidden');
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, [open]);

  const requestClose = useCallback(() => {
    if (isClosing) return;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      onClose();
      return;
    }

    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsClosing(false);
      onClose();
    }, 200);
  }, [isClosing, onClose]);

  if (!open) return null;

  const handleToggleExpand = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
      className={`font-display relative m-0 mb-auto flex max-h-[84dvh] min-h-60 w-full max-w-none flex-col overflow-hidden rounded-none border-x-0 border-t-0 border-b border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_64px_rgba(0,0,0,0.82)] backdrop:bg-black/75 backdrop:backdrop-blur-sm backdrop:transition-opacity sm:m-auto sm:h-[min(84dvh,42rem)] sm:max-h-none sm:w-[calc(100%-1.5rem)] sm:max-w-[26rem] sm:border ${
        isClosing
          ? 'motion-safe:animate-notifications-up sm:motion-safe:animate-notifications-fade-out backdrop:opacity-0'
          : 'motion-safe:animate-notifications-down sm:motion-safe:animate-notifications-fade-in'
      }`}
    >
      {/* Modal Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/45 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <BellIcon className="size-4 shrink-0 text-zinc-300" />
          <div className="flex min-w-0 items-center gap-2">
            <h2 id={titleId} className="truncate text-sm font-semibold text-white sm:text-base">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread`}
                className="bg-brand-400 grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1.5 text-[11px] leading-none font-bold text-black tabular-nums"
              >
                {unreadCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onMarkAllRead}
              className="focus-visible:outline-brand-400 inline-flex items-center gap-1 rounded-none px-2 py-1 text-[11px] font-medium text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-50"
            >
              <CheckCheckIcon className="text-brand-400 size-3.5" />
              <span>Mark all read</span>
            </button>
          )}
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close notifications"
            className="focus-visible:outline-brand-400 grid size-8 place-items-center rounded-none text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4.5" />
          </button>
        </div>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="shrink-0 border-b border-red-400/20 bg-red-500/10 px-4 py-2 text-xs text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {/* Vertically Scrollable Notifications List */}
      <div className="no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3">
        {items.length === 0 ? (
          <div className="flex h-full min-h-56 flex-col items-center justify-center px-6 text-center">
            <span className="grid size-12 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400">
              <BellIcon className="size-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-white">No notifications</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-400">
              You are all caught up. Membership alerts, trainer messages, and appointment updates
              will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <NotificationSwipeItem
                key={item.id}
                item={item}
                locale={locale}
                expanded={expandedId === item.id}
                lastWheelDismissAtRef={lastWheelDismissAtRef}
                onToggleExpand={handleToggleExpand}
                onSwipeDismiss={(id, direction) => {
                  if (expandedId === id) setExpandedId(null);
                  onSwipeDismiss(id, direction);
                }}
                onNavigate={onClose}
              />
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
