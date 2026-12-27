'use client';

import { CalendarIcon, ChevronRightIcon, ClockIcon, MapPinIcon, PlusIcon } from '@/shared/ui/icons';
import { quietButton } from '../../members/components/styles';
import {
  addDaysIso,
  DAY_NAMES,
  DAY_SHORT_NAMES,
  dayOfWeekFromIsoDate,
  weekDatesFor,
} from '../lib/schedule-rules';
import type {
  AvailabilitySlot,
  CalendarViewMode,
  DayOfWeek,
  ScheduledAppointment,
} from '../types/trainer-schedule.types';
import {
  APPOINTMENT_STATUS_META,
  APPOINTMENT_TYPE_LABELS,
  AppointmentStatusBadge,
  formatIsoDateFull,
  formatIsoDateShort,
} from './schedule-status';

/**
 * Daily and Weekly schedule calendar view with date navigation, clear status indicators, and
 * visible available vs. unavailable working windows.
 */
export function ScheduleCalendar({
  viewMode,
  onChangeViewMode,
  selectedDate,
  todayDate,
  onChangeDate,
  appointments,
  availability,
  onOpenAppointment,
  onScheduleForDate,
}: {
  viewMode: CalendarViewMode;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  selectedDate: string;
  todayDate: string;
  onChangeDate: (isoDate: string) => void;
  appointments: ScheduledAppointment[];
  availability: AvailabilitySlot[];
  onOpenAppointment: (apt: ScheduledAppointment) => void;
  onScheduleForDate: (isoDate: string) => void;
}) {
  const weekDates = weekDatesFor(selectedDate);
  const selectedDow = dayOfWeekFromIsoDate(selectedDate) ?? (1 as DayOfWeek);

  const stepDays = viewMode === 'week' ? 7 : 1;
  const headerRangeLabel =
    viewMode === 'week'
      ? `${formatIsoDateShort(weekDates[0])} – ${formatIsoDateShort(weekDates[6])}`
      : formatIsoDateFull(selectedDate);

  const slotsForDow = (dow: DayOfWeek) =>
    availability
      .filter((s) => s.dayOfWeek === dow)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const aptsForDate = (date: string) =>
    appointments
      .filter((a) => a.date === date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div>
      {/* Controls bar: Date navigation + Day/Week switcher */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-black/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeDate(addDaysIso(selectedDate, -stepDays))}
            aria-label={viewMode === 'week' ? 'Previous week' : 'Previous day'}
            className={`${quietButton} h-9 px-3 text-xs`}
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => onChangeDate(todayDate)}
            className={`${quietButton} h-9 px-3 text-xs ${
              selectedDate === todayDate ? 'border-brand-400/60 text-brand-300' : ''
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onChangeDate(addDaysIso(selectedDate, stepDays))}
            aria-label={viewMode === 'week' ? 'Next week' : 'Next day'}
            className={`${quietButton} h-9 px-3 text-xs`}
          >
            Next →
          </button>
          <span className="ml-1 text-sm font-semibold text-white">{headerRangeLabel}</span>
        </div>

        <div
          role="group"
          aria-label="Calendar view"
          className="inline-flex border border-white/20 bg-black/50"
        >
          {(['day', 'week'] as CalendarViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={viewMode === mode}
              onClick={() => onChangeViewMode(mode)}
              className={`h-9 px-3.5 text-xs font-semibold capitalize motion-safe:transition-colors ${
                viewMode === mode
                  ? 'bg-brand-400 text-black'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {mode === 'day' ? 'Daily' : 'Weekly'}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'day' ? (
        <div className="space-y-4">
          {/* Day Availability Bar */}
          <section className="border border-white/15 bg-zinc-900/75 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase">
                {DAY_NAMES[selectedDow]} Availability
              </p>
              <button
                type="button"
                onClick={() => onScheduleForDate(selectedDate)}
                className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold"
              >
                <PlusIcon className="size-3.5" />
                Schedule on this day
              </button>
            </div>
            {slotsForDow(selectedDow).length === 0 ? (
              <p className="mt-2 text-xs text-white/55">
                No availability blocks configured for {DAY_NAMES[selectedDow]}.
              </p>
            ) : (
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {slotsForDow(selectedDow).map((slot) => (
                  <li
                    key={slot.id}
                    className={`border px-3 py-1.5 text-xs ${
                      slot.isAvailable
                        ? 'border-brand-400/35 bg-brand-400/10 text-white'
                        : 'border-dashed border-amber-300/40 bg-black/50 text-amber-200/90'
                    }`}
                  >
                    <span className="font-mono font-semibold">
                      {slot.startTime}–{slot.endTime}
                    </span>{' '}
                    <span className="text-white/70">
                      ·{' '}
                      {slot.isAvailable
                        ? `Available (${slot.branchName})`
                        : `Unavailable${slot.label ? ` · ${slot.label}` : ''}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Daily Appointments List */}
          {aptsForDate(selectedDate).length === 0 ? (
            <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
              <CalendarIcon aria-hidden="true" className="mx-auto size-7 text-white/45" />
              <p className="mt-3 text-sm font-semibold text-white">
                No appointments scheduled on {formatIsoDateFull(selectedDate)}
              </p>
              <button
                type="button"
                onClick={() => onScheduleForDate(selectedDate)}
                className={`${quietButton} mt-4`}
              >
                <PlusIcon className="size-4" />
                Schedule Session
              </button>
            </section>
          ) : (
            <ul className="space-y-2">
              {aptsForDate(selectedDate).map((apt) => {
                const meta = APPOINTMENT_STATUS_META[apt.status];
                return (
                  <li key={apt.id}>
                    <button
                      type="button"
                      onClick={() => onOpenAppointment(apt)}
                      className={`focus-visible:outline-brand-400 flex w-full flex-col gap-3 border p-4 text-left hover:bg-zinc-800/80 focus-visible:outline-2 sm:flex-row sm:items-center sm:justify-between ${
                        meta.isActive
                          ? 'border-white/20 bg-zinc-900/80'
                          : 'border-white/10 bg-black/45 opacity-85'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                        <span className="border-brand-400/35 bg-brand-400/10 text-brand-300 shrink-0 border px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums">
                          {apt.startTime}–{apt.endTime}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-sm font-semibold ${meta.textClass}`}>
                              {apt.memberName}
                            </span>
                            <span className="border border-white/15 bg-black/40 px-2 py-0.5 text-[11px] text-white/75">
                              {APPOINTMENT_TYPE_LABELS[apt.type]}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60">
                            <span className="inline-flex items-center gap-1">
                              <ClockIcon className="size-3.5" />
                              {apt.startTime} – {apt.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPinIcon className="size-3.5" />
                              {apt.branchName}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <AppointmentStatusBadge status={apt.status} />
                        <ChevronRightIcon className="size-4 text-white/50" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        /* Weekly 7-Day Grid */
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {weekDates.map((dateIso) => {
            const dow = dayOfWeekFromIsoDate(dateIso) ?? (1 as DayOfWeek);
            const dayApts = aptsForDate(dateIso);
            const daySlots = slotsForDow(dow);
            const hasOpenSlot = daySlots.some((s) => s.isAvailable);
            const isToday = dateIso === todayDate;

            return (
              <section
                key={dateIso}
                aria-label={formatIsoDateFull(dateIso)}
                className={`flex min-h-48 flex-col border bg-zinc-900/75 ${
                  isToday ? 'border-brand-400/70' : 'border-white/15'
                }`}
              >
                <div
                  className={`flex items-center justify-between border-b px-3 py-2 ${
                    isToday ? 'border-brand-400/30 bg-brand-400/10' : 'border-white/10 bg-black/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChangeDate(dateIso);
                      onChangeViewMode('day');
                    }}
                    className="text-left hover:underline"
                  >
                    <span className="block text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">
                      {DAY_SHORT_NAMES[dow]}
                    </span>
                    <span className="text-xs font-semibold text-white">
                      {formatIsoDateShort(dateIso)}
                    </span>
                  </button>
                  {hasOpenSlot && (
                    <button
                      type="button"
                      aria-label={`Schedule on ${formatIsoDateShort(dateIso)}`}
                      onClick={() => onScheduleForDate(dateIso)}
                      className="grid size-7 place-items-center border border-white/15 text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <PlusIcon className="size-3.5" />
                    </button>
                  )}
                </div>

                {/* Compact Availability Summary */}
                <div className="border-b border-white/10 px-2.5 py-1.5 text-[10px]">
                  {daySlots.length === 0 || !hasOpenSlot ? (
                    <span className="text-amber-200/80">Unavailable</span>
                  ) : (
                    <span className="text-brand-300/90">
                      {daySlots
                        .filter((s) => s.isAvailable)
                        .map((s) => `${s.startTime}–${s.endTime}`)
                        .join(', ')}
                    </span>
                  )}
                </div>

                {/* Day Sessions */}
                <div className="flex-1 space-y-1.5 p-2">
                  {dayApts.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-white/40">No sessions</p>
                  ) : (
                    dayApts.map((apt) => {
                      const meta = APPOINTMENT_STATUS_META[apt.status];
                      return (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => onOpenAppointment(apt)}
                          className={`focus-visible:outline-brand-400 w-full border p-2 text-left hover:bg-white/10 focus-visible:outline-2 ${
                            meta.isActive
                              ? 'border-white/20 bg-black/50'
                              : 'border-white/10 bg-black/30 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-semibold text-white">
                              {apt.startTime}
                            </span>
                            <span
                              aria-label={meta.label}
                              title={meta.label}
                              className={`size-1.5 rounded-full ${meta.dot}`}
                            />
                          </div>
                          <p className="mt-0.5 truncate text-xs font-semibold text-white">
                            {apt.memberName}
                          </p>
                          <p className="truncate text-[10px] text-white/55">
                            {APPOINTMENT_TYPE_LABELS[apt.type]}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
