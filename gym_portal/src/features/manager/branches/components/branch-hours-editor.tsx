'use client';

import type { Weekday } from '@/features/gym-directory';
import { WEEKDAY_FULL_LABELS } from '@/features/desk/gym-info/lib/desk-gym-info-rules';
import { WEEKDAYS } from '@/features/gym-directory/lib/opening-hours';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { copyDayHoursToTargets } from '../lib/manager-branches-rules';
import type { WeeklyHoursDraft } from '../types/manager-branches.types';

const WEEKDAY_TARGETS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

/**
 * Compact weekly opening hours editor (Mon–Sun) supporting per-day Open/Closed toggles
 * and one-click copying to weekdays or all days.
 */
export function BranchHoursEditor({
  value,
  onChange,
  disabled = false,
  error,
}: {
  value: WeeklyHoursDraft;
  onChange: (next: WeeklyHoursDraft) => void;
  disabled?: boolean;
  error?: string;
}) {
  const updateDay = (day: Weekday, patch: Partial<WeeklyHoursDraft[Weekday]>) => {
    onChange({
      ...value,
      [day]: { ...value[day], ...patch },
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <span className="text-[11px] text-white/50">Copy Monday hours:</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(copyDayHoursToTargets(value, 'mon', WEEKDAY_TARGETS))}
            className="border border-white/20 bg-black/30 px-2 py-1 text-[11px] font-semibold text-white/80 hover:border-white/40 hover:text-white disabled:opacity-40"
          >
            Weekdays
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(copyDayHoursToTargets(value, 'mon', WEEKDAYS))}
            className="border border-white/20 bg-black/30 px-2 py-1 text-[11px] font-semibold text-white/80 hover:border-white/40 hover:text-white disabled:opacity-40"
          >
            All days
          </button>
        </div>
      </div>

      <ul className="divide-y divide-white/10 border border-white/15 bg-black/30">
        {WEEKDAYS.map((day) => {
          const entry = value[day];
          return (
            <li
              key={day}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <label className="flex min-w-28 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={!entry.closed}
                  disabled={disabled}
                  onChange={(e) => updateDay(day, { closed: !e.target.checked })}
                  className="accent-brand-400 size-3.5 shrink-0"
                />
                <span className={entry.closed ? 'text-white/45' : 'font-medium text-white'}>
                  {WEEKDAY_FULL_LABELS[day]}
                </span>
              </label>

              {entry.closed ? (
                <span className="text-white/45">Closed</span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="time"
                    value={entry.open}
                    disabled={disabled}
                    aria-label={`${WEEKDAY_FULL_LABELS[day]} opening time`}
                    onChange={(e) => updateDay(day, { open: e.target.value })}
                    className={`${portalFieldSurface} h-7 px-1.5 text-xs tabular-nums`}
                  />
                  <span className="text-white/40">–</span>
                  <input
                    type="time"
                    value={entry.close}
                    disabled={disabled}
                    aria-label={`${WEEKDAY_FULL_LABELS[day]} closing time`}
                    onChange={(e) => updateDay(day, { close: e.target.value })}
                    className={`${portalFieldSurface} h-7 px-1.5 text-xs tabular-nums`}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="text-xs text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
