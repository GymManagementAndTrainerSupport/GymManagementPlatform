'use client';

import { useSyncExternalStore } from 'react';
import { isOpenAt } from '@/features/gym-directory/lib/opening-hours';
import type { OpeningHours } from '@/features/gym-directory';

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);

/**
 * "Open now" / "Closed now" for one branch, from its published hours and time zone. Worked out in
 * the visitor's browser (so cached pages never show a stale status) and refreshed every minute.
 * Renders nothing until then, or when the hours are not published.
 */
export function OpenStatus({
  hours,
  openLabel,
  closedLabel,
  className = '',
  openClassName,
  closedClassName,
}: {
  hours: OpeningHours | null;
  openLabel: string;
  closedLabel: string;
  className?: string;
  openClassName: string;
  closedClassName: string;
}) {
  const minute = useSyncExternalStore(subscribe, currentMinute, () => null);
  if (minute === null || !hours) return null;
  const open = isOpenAt(hours, new Date(minute * 60_000));
  if (open === null) return null;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${open ? openClassName : closedClassName}`}
      />
      {open ? openLabel : closedLabel}
    </span>
  );
}
