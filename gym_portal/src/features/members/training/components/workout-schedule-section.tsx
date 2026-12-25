'use client';

import type { Locale } from '@/shared/i18n/config';
import {
  portalGlassPanel,
  portalInteractiveCard,
} from '@/shared/layout/portal/portal-styles';
import {
  addDaysIso,
  DAY_NAMES,
  DAY_SHORT_NAMES,
  dayOfWeekFromIsoDate,
  weekDatesFor,
} from '@/shared/utils/calendar-week';
import { formatShortDate } from '@/shared/utils/format-date';
import { ArrowRightIcon, CheckCheckIcon } from '@/shared/ui/icons';
import { WheelColumn, type WheelOption } from '@/shared/ui/wheel-picker';
import type {
  MemberScheduledWorkoutSession,
  MemberSessionStatus,
} from '../types/member-training.types';

const SESSION_STATUS_META: Record<
  MemberSessionStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  COMPLETED: {
    label: 'Completed',
    dotClass: 'bg-brand-400',
    badgeClass: 'border-brand-400/35 bg-brand-400/15 text-brand-300',
  },
  TODAY: {
    label: 'Today',
    dotClass: 'bg-brand-400',
    badgeClass: 'border-brand-400 bg-brand-400/20 text-brand-200',
  },
  UPCOMING: {
    label: 'Upcoming',
    dotClass: 'bg-sky-300',
    badgeClass: 'border-sky-300/35 bg-sky-400/10 text-sky-200',
  },
  MISSED: {
    label: 'Missed',
    dotClass: 'bg-rose-400',
    badgeClass: 'border-rose-300/35 bg-rose-500/15 text-rose-200',
  },
};

export { SESSION_STATUS_META };

export function WorkoutScheduleSection({
  locale,
  todayDate,
  weekAnchorDate,
  onChangeWeekAnchor,
  sessions,
  selectedDate,
  selectedSessionId,
  onSelectDate,
  onOpenMobileSession,
}: {
  locale: Locale;
  todayDate: string;
  weekAnchorDate: string;
  onChangeWeekAnchor: (nextDate: string) => void;
  sessions: MemberScheduledWorkoutSession[];
  selectedDate: string;
  selectedSessionId: string | null;
  onSelectDate: (isoDate: string) => void;
  onOpenMobileSession: (sessionId: string) => void;
}) {
  const weekDates = weekDatesFor(weekAnchorDate);
  const currentWeekStart = weekDatesFor(todayDate)[0];
  const isCurrentWeek = weekDates[0] === currentWeekStart;

  const sessionsByDate = new Map<string, MemberScheduledWorkoutSession>();
  for (const session of sessions) {
    sessionsByDate.set(session.scheduledDate, session);
  }

  const wheelOptions: WheelOption[] = weekDates.map((isoDate) => {
    const dow = dayOfWeekFromIsoDate(isoDate) ?? 1;
    const session = sessionsByDate.get(isoDate);
    const dayNum = isoDate.slice(8, 10);
    const isToday = isoDate === todayDate;
    const dayTag = isToday ? 'Today' : `${DAY_SHORT_NAMES[dow]} ${dayNum}`;
    const summary = session
      ? `Day ${session.dayNumber} · ${SESSION_STATUS_META[session.status].label}`
      : 'Rest day';
    return {
      value: isoDate,
      label: `${dayTag} — ${summary}`,
    };
  });

  const activeWheelDate = weekDates.includes(selectedDate) ? selectedDate : weekDates[0];
  const activeMobileSession = sessionsByDate.get(activeWheelDate) ?? null;
  const activeWheelDow = dayOfWeekFromIsoDate(activeWheelDate) ?? 1;

  return (
    <section
      aria-labelledby="workout-schedule-heading"
      className={`${portalGlassPanel} rounded p-5 sm:p-6`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <p className="text-xs font-medium tracking-[0.04em] text-white/75 uppercase">
            Weekly Workout Schedule
          </p>
          <h3 id="workout-schedule-heading" className="mt-1 text-base font-semibold text-white">
            {formatShortDate(weekDates[0], locale)} – {formatShortDate(weekDates[6], locale)}
          </h3>
        </div>

        <div className="ml-auto flex flex-nowrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeWeekAnchor(addDaysIso(weekAnchorDate, -7))}
            aria-label="Previous week"
            className="focus-visible:outline-brand-400 inline-flex h-8 shrink-0 items-center justify-center rounded border border-white/20 bg-black/30 px-2.5 text-[11px] font-semibold whitespace-nowrap text-white motion-safe:transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline-2"
          >
            ← Prev
          </button>
          {!isCurrentWeek && (
            <button
              type="button"
              onClick={() => onChangeWeekAnchor(todayDate)}
              className="focus-visible:outline-brand-400 inline-flex h-8 shrink-0 items-center justify-center rounded border border-white/20 bg-black/30 px-2.5 text-[11px] font-semibold whitespace-nowrap text-white motion-safe:transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline-2"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeWeekAnchor(addDaysIso(weekAnchorDate, 7))}
            aria-label="Next week"
            className="focus-visible:outline-brand-400 inline-flex h-8 shrink-0 items-center justify-center rounded border border-white/20 bg-black/30 px-2.5 text-[11px] font-semibold whitespace-nowrap text-white motion-safe:transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline-2"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Mobile & tablet: compact scrollable wheel day selector + selected day card */}
      <div className="mt-4 space-y-3 lg:hidden">
        <div className="rounded border border-white/15 bg-zinc-950/85 px-3 py-2">
          <WheelColumn
            ariaLabel="Select weekday in schedule"
            options={wheelOptions}
            value={activeWheelDate}
            onChange={onSelectDate}
            fadeFromClass="from-zinc-950 via-zinc-950/80"
          />
        </div>

        {activeMobileSession ? (
          <button
            type="button"
            onClick={() => onOpenMobileSession(activeMobileSession.id)}
            className={`${portalInteractiveCard} flex w-full items-center justify-between gap-4 p-4 text-left`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-brand-300 text-xs font-semibold">
                  {DAY_NAMES[activeWheelDow]} · Day {activeMobileSession.dayNumber}
                </span>
                <span
                  className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${SESSION_STATUS_META[activeMobileSession.status].badgeClass}`}
                >
                  {SESSION_STATUS_META[activeMobileSession.status].label}
                </span>
              </div>
              <p className="mt-1 truncate text-base font-semibold text-white">
                {activeMobileSession.dayTitle}
              </p>
              <p className="mt-0.5 text-xs text-white/65">
                {activeMobileSession.exercises.length} exercises · Tap to open workout
              </p>
            </div>
            <ArrowRightIcon className="text-brand-400 size-5 shrink-0" />
          </button>
        ) : (
          <div className="rounded border border-white/15 bg-black/35 px-4 py-3 text-xs text-white/70">
            <p className="font-semibold text-white">
              {DAY_NAMES[activeWheelDow]} ({formatShortDate(activeWheelDate, locale)}) — Rest day
            </p>
            <p className="mt-0.5 text-white/55">
              Scroll the wheel above to select a scheduled training day.
            </p>
          </div>
        )}
      </div>

      {/* Desktop: compact 7-column Monday–Sunday schedule bar */}
      <div className="mt-4 hidden gap-2.5 lg:grid lg:grid-cols-7">
        {weekDates.map((isoDate) => {
          const dow = dayOfWeekFromIsoDate(isoDate) ?? 1;
          const session = sessionsByDate.get(isoDate);
          const isToday = isoDate === todayDate;
          const dayNum = isoDate.slice(8, 10);

          if (!session) {
            return (
              <div
                key={isoDate}
                className={`flex flex-col justify-between rounded border px-3 py-3 text-xs ${
                  isToday
                    ? 'border-brand-400/50 bg-black/45'
                    : 'border-white/10 bg-black/25 text-white/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white/70">{DAY_SHORT_NAMES[dow]}</span>
                  <span className="tabular-nums text-white/50">{dayNum}</span>
                </div>
                <p className="mt-4 text-[11px] text-white/45">Rest day</p>
              </div>
            );
          }

          const selected = selectedSessionId === session.id;
          const meta = SESSION_STATUS_META[session.status];

          return (
            <button
              key={isoDate}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectDate(isoDate)}
              className={`focus-visible:outline-brand-400 flex flex-col justify-between rounded border px-3 py-3 text-left motion-safe:transition-colors focus-visible:outline-2 ${
                selected
                  ? 'border-brand-400 bg-brand-400/15 ring-1 ring-brand-400/50'
                  : isToday
                    ? 'border-brand-400/55 bg-white/10 hover:bg-white/15'
                    : 'border-white/15 bg-black/40 hover:border-white/30 hover:bg-white/[0.08]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-white">
                    {DAY_SHORT_NAMES[dow]} {dayNum}
                  </span>
                  {session.status === 'COMPLETED' ? (
                    <CheckCheckIcon className="text-brand-400 size-3.5 shrink-0" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`size-2 shrink-0 rounded-full ${meta.dotClass}`}
                    />
                  )}
                </div>

                <p className="mt-2 text-[11px] font-semibold text-brand-300">
                  Day {session.dayNumber}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs font-medium text-white">
                  {session.dayTitle}
                </p>
              </div>

              <div className="mt-3">
                <span
                  className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
