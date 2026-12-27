'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  CheckCheckIcon,
  ChevronRightIcon,
} from '@/shared/ui/icons';
import {
  evaluatePointerGestureMove,
  evaluateWheelSwipeStep,
  formatRelativeNotificationTime,
  resolveSwipeDismissDirection,
  type SwipeDirection,
  WHEEL_INACTIVITY_RESET_MS,
} from '../lib/notification-rules';
import type { NotificationRecord } from '../types/notifications.types';

export function NotificationSwipeItem({
  item,
  locale,
  expanded,
  lastWheelDismissAtRef,
  onToggleExpand,
  onSwipeDismiss,
  onNavigate,
}: {
  item: NotificationRecord;
  locale: Locale;
  expanded: boolean;
  lastWheelDismissAtRef?: React.RefObject<number>;
  onToggleExpand: (id: string) => void;
  onSwipeDismiss: (id: string, direction: SwipeDirection) => void;
  onNavigate: () => void;
}) {
  const detailsId = useId();
  const cardRef = useRef<HTMLDivElement>(null);

  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitingDirection, setExitingDirection] = useState<SwipeDirection | null>(null);

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    isSwiping: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    isSwiping: false,
  });

  const wheelOffsetRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const cleanupWindowListenersRef = useRef<(() => void) | null>(null);
  const exitingRef = useRef(false);

  const clearSwipeFlagSoon = () => {
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 0);
  };

  const triggerDismissAnimation = useCallback(
    (direction: SwipeDirection) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
      wheelOffsetRef.current = 0;

      const width = cardRef.current?.offsetWidth ?? 340;
      setExitingDirection(direction);
      setIsDragging(false);
      setOffsetX(direction === 'left' ? -(width + 24) : width + 24);
      exitTimerRef.current = window.setTimeout(() => {
        onSwipeDismiss(item.id, direction);
      }, 170);
    },
    [item.id, onSwipeDismiss]
  );

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      cleanupWindowListenersRef.current?.();
    };
  }, []);

  // Support two-finger horizontal trackpad swipes (`wheel` deltaX) cleanly without blocking vertical scroll.
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      if (exitingRef.current || gestureRef.current.active) return;

      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-no-swipe="true"]')) return;

      const now = performance.now();
      const lastDismiss = lastWheelDismissAtRef?.current ?? 0;
      const step = evaluateWheelSwipeStep({
        deltaX: event.deltaX,
        deltaY: event.deltaY,
        currentOffsetX: wheelOffsetRef.current,
        nowMs: now,
        lastDismissAtMs: lastDismiss,
      });

      if (!step.handled) return;

      event.preventDefault();

      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }

      if (step.dismissDirection) {
        if (lastWheelDismissAtRef) {
          lastWheelDismissAtRef.current = now;
        }
        triggerDismissAnimation(step.dismissDirection);
        return;
      }

      wheelOffsetRef.current = step.nextOffsetX;
      setIsDragging(step.nextOffsetX !== 0);
      setOffsetX(step.nextOffsetX);

      if (step.nextOffsetX !== 0) {
        wheelResetTimerRef.current = window.setTimeout(() => {
          wheelOffsetRef.current = 0;
          setIsDragging(false);
          setOffsetX(0);
        }, WHEEL_INACTIVITY_RESET_MS);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, [lastWheelDismissAtRef, triggerDismissAnimation]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (exitingRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-no-swipe="true"]')) return;

    cleanupWindowListenersRef.current?.();
    didSwipeRef.current = false;

    gestureRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      isSwiping: false,
    };

    const handleWindowPointerMove = (moveEvent: PointerEvent) => {
      const state = gestureRef.current;
      if (!state.active || state.pointerId !== moveEvent.pointerId || exitingRef.current) return;

      const dx = moveEvent.clientX - state.startX;
      const dy = moveEvent.clientY - state.startY;
      const disposition = evaluatePointerGestureMove({
        dx,
        dy,
        isSwiping: state.isSwiping,
      });

      if (disposition === 'scroll') {
        state.active = false;
        state.pointerId = null;
        cleanupWindowListenersRef.current?.();
        cleanupWindowListenersRef.current = null;
        return;
      }

      if (disposition !== 'swipe') return;

      if (!state.isSwiping) {
        state.isSwiping = true;
        didSwipeRef.current = true;
        setIsDragging(true);
      }

      const now = performance.now();
      const dt = Math.max(1, now - state.lastTime);
      state.velocityX = (moveEvent.clientX - state.lastX) / dt;
      state.lastX = moveEvent.clientX;
      state.lastTime = now;
      setOffsetX(dx);
    };

    const handleWindowPointerEnd = (endEvent: PointerEvent) => {
      const state = gestureRef.current;
      if (!state.active || state.pointerId !== endEvent.pointerId) return;

      const wasSwiping = state.isSwiping;
      const finalOffset = wasSwiping ? endEvent.clientX - state.startX : 0;
      const finalVelocity = state.velocityX;

      state.active = false;
      state.pointerId = null;
      state.isSwiping = false;
      cleanupWindowListenersRef.current?.();
      cleanupWindowListenersRef.current = null;

      if (!wasSwiping) return;

      clearSwipeFlagSoon();
      const direction = resolveSwipeDismissDirection({
        offsetX: finalOffset,
        containerWidth: cardRef.current?.offsetWidth,
        velocityX: finalVelocity,
      });

      if (direction) {
        triggerDismissAnimation(direction);
      } else {
        setIsDragging(false);
        setOffsetX(0);
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerEnd);
    window.addEventListener('pointercancel', handleWindowPointerEnd);
    cleanupWindowListenersRef.current = () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerEnd);
      window.removeEventListener('pointercancel', handleWindowPointerEnd);
    };
  };

  const handleToggleClick = () => {
    if (didSwipeRef.current || exitingRef.current) return;
    onToggleExpand(item.id);
  };

  const relativeTime = formatRelativeNotificationTime(item.createdAt);
  const swipeHintSide = offsetX > 0 ? 'right' : offsetX < 0 ? 'left' : null;
  const swipeProgress = Math.min(1, Math.abs(offsetX) / 90);

  return (
    <div className="relative overflow-hidden rounded-none">
      {/* Swipe underlay revealed cleanly when dragging or swiping left or right */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-between px-4 transition-colors ${
          swipeHintSide
            ? 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-200'
            : 'bg-white/[0.02] text-transparent'
        }`}
        style={{ opacity: swipeHintSide ? Math.max(0.35, swipeProgress) : 0 }}
      >
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
            swipeHintSide === 'right' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <CheckCheckIcon className="size-4 text-emerald-400" />
          <span>Mark read &amp; dismiss</span>
        </span>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
            swipeHintSide === 'left' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span>Mark read &amp; dismiss</span>
          <CheckCheckIcon className="size-4 text-emerald-400" />
        </span>
      </div>

      {/* Foreground interactive notification card */}
      <div
        ref={cardRef}
        draggable={false}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={handlePointerDown}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          opacity: exitingDirection ? 0 : 1,
          transition: isDragging
            ? 'none'
            : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 170ms ease',
        }}
        className={`relative touch-pan-y rounded-none border select-none ${
          item.read
            ? 'border-white/10 bg-zinc-900/75 text-zinc-300'
            : 'border-brand-400/25 bg-zinc-900 text-white'
        }`}
      >
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={handleToggleClick}
          className="focus-visible:outline-brand-400 flex w-full items-start gap-3 rounded-none p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p
                className={`min-w-0 truncate text-sm ${
                  item.read ? 'font-medium text-zinc-300' : 'font-semibold text-white'
                }`}
              >
                {item.title}
              </p>
              <span
                className={`shrink-0 text-[11px] font-medium ${
                  item.read ? 'text-zinc-500' : 'text-zinc-300'
                }`}
              >
                {relativeTime}
              </span>
            </div>

            <p
              id={detailsId}
              className={`mt-1 text-xs leading-relaxed ${
                expanded ? 'text-zinc-200' : 'line-clamp-1 text-zinc-400'
              }`}
            >
              {expanded ? item.fullMessage : item.preview}
            </p>
          </div>

          <ChevronRightIcon
            className={`mt-1 size-4 shrink-0 text-zinc-500 transition-transform duration-150 ${
              expanded ? 'rotate-90 text-zinc-300' : ''
            }`}
          />
        </button>

        {expanded && item.actionHref && (
          <div
            data-no-swipe="true"
            className="flex items-center justify-end px-3.5 pt-0.5 pb-3 text-xs"
          >
            <Link
              href={`/${locale}${item.actionHref}`}
              onClick={onNavigate}
              className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex items-center gap-1 rounded-none px-1 py-0.5 text-[11px] font-semibold focus-visible:outline-2"
            >
              <span>{item.actionLabel ?? 'View details'}</span>
              <ChevronRightIcon className="size-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
