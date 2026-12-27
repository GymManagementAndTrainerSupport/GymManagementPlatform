'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CalendarIcon, ChevronRightIcon, PlusIcon } from '@/shared/ui/icons';
import { field } from '../../../members/components/styles';
import {
  DAY_NAMES,
  validateAvailabilityInput,
  WEEKDAY_ORDER,
} from '../../../schedule/lib/schedule-rules';
import type {
  AvailabilityFieldErrors,
  AvailabilitySlot,
  DayOfWeek,
} from '../../../schedule/types/trainer-schedule.types';
import { removeProfileAvailabilityAction, saveProfileAvailabilityAction } from '../../actions';
import { WheelColumn, type WheelOption } from './wheel-picker';

const labelCls = 'mb-1 block text-[11px] font-semibold tracking-[0.06em] text-white/50 uppercase';

const DAY_OPTIONS: WheelOption[] = WEEKDAY_ORDER.map((day) => ({
  value: String(day),
  label: DAY_NAMES[day],
}));

function buildHourOptions(extraValue?: string): WheelOption[] {
  const times = new Set<string>();
  for (let h = 5; h <= 22; h += 1) {
    const hh = String(h).padStart(2, '0');
    times.add(`${hh}:00`);
    if (h < 22) times.add(`${hh}:30`);
  }
  if (extraValue && /^\d{2}:\d{2}$/.test(extraValue)) {
    times.add(extraValue);
  }
  return Array.from(times)
    .sort((a, b) => a.localeCompare(b))
    .map((t) => ({ value: t, label: t }));
}

export function AvailabilitySection({
  locale,
  availability,
  branches,
  onAvailabilityChange,
  onDirtyChange,
}: {
  locale: Locale;
  availability: AvailabilitySlot[];
  branches: string[];
  onAvailabilityChange: (next: AvailabilitySlot[], notice: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const [editMode, setEditMode] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<AvailabilitySlot | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [branchName, setBranchName] = useState(branches[0] ?? 'Bole Main Branch');
  const [isAvailable, setIsAvailable] = useState(true);
  const [label, setLabel] = useState('');
  const [errors, setErrors] = useState<AvailabilityFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const startOptions = useMemo(() => buildHourOptions(startTime), [startTime]);
  const endOptions = useMemo(() => buildHourOptions(endTime), [endTime]);

  useEffect(() => {
    onDirtyChange(modalOpen);
  }, [modalOpen, onDirtyChange]);

  const openNew = () => {
    setEditingSlot(null);
    setDayOfWeek(1);
    setStartTime('09:00');
    setEndTime('17:00');
    setBranchName(branches[0] ?? 'Bole Main Branch');
    setIsAvailable(true);
    setLabel('');
    setErrors(null);
    setMessage(null);
    setModalOpen(true);
  };

  const openEdit = (slot: AvailabilitySlot) => {
    setEditingSlot(slot);
    setDayOfWeek(slot.dayOfWeek);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setBranchName(slot.branchName);
    setIsAvailable(slot.isAvailable);
    setLabel(slot.label ?? '');
    setErrors(null);
    setMessage(null);
    setModalOpen(true);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { dayOfWeek, startTime, endTime, branchName, isAvailable, label };
    const found = validateAvailabilityInput(input, availability, editingSlot?.id);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage(found.overlap ?? found.endTime ?? 'Check the highlighted availability times.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveProfileAvailabilityAction({
        locale,
        slotId: editingSlot?.id ?? null,
        input,
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      const next = editingSlot
        ? availability.map((s) => (s.id === result.slot.id ? result.slot : s))
        : [...availability, result.slot];
      setModalOpen(false);
      onDirtyChange(false);
      onAvailabilityChange(
        next,
        editingSlot ? 'Availability window updated.' : 'Availability window added.'
      );
    });
  };

  const handleRemove = () => {
    if (!editingSlot) return;
    startTransition(async () => {
      const res = await removeProfileAvailabilityAction({ locale, slotId: editingSlot.id });
      if (!res.ok) {
        setMessage(res.message);
        return;
      }
      const removedId = editingSlot.id;
      setModalOpen(false);
      onDirtyChange(false);
      onAvailabilityChange(
        availability.filter((s) => s.id !== removedId),
        'Availability window removed.'
      );
    });
  };

  const orderedSlots = WEEKDAY_ORDER.flatMap((day) =>
    availability
      .filter((s) => s.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-white/50">
          {editMode ? 'Tap a window below to edit or remove' : 'Weekly working windows & days off'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openNew}
            className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold hover:bg-white/[0.06]"
          >
            <PlusIcon className="size-3.5" />
            <span>Add</span>
          </button>
          {orderedSlots.length > 0 && (
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold motion-safe:transition-colors ${
                editMode
                  ? 'bg-brand-400/15 text-brand-300'
                  : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {editMode ? 'Done' : 'Edit'}
            </button>
          )}
        </div>
      </div>

      {orderedSlots.length === 0 ? (
        <div className="py-8 text-center">
          <CalendarIcon className="mx-auto size-5 text-white/45" />
          <p className="mt-2 text-sm font-medium text-white">No availability added</p>
          <p className="mt-0.5 text-xs text-white/50">Add your weekly coaching hours above.</p>
        </div>
      ) : (
        <ul className="space-y-1">
          {orderedSlots.map((slot) => {
            const content = (
              <div className="min-w-0 flex-1 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-white">
                    {DAY_NAMES[slot.dayOfWeek]} ·{' '}
                    <span className="font-mono text-xs">
                      {slot.startTime}–{slot.endTime}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      slot.isAvailable
                        ? 'bg-brand-400/15 text-brand-300'
                        : 'bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {slot.isAvailable ? 'Available' : 'Blocked'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/50">
                  {slot.branchName}
                  {slot.label ? ` · ${slot.label}` : ''}
                </p>
              </div>
            );

            return (
              <li key={slot.id}>
                {editMode ? (
                  <button
                    type="button"
                    onClick={() => openEdit(slot)}
                    className="focus-visible:outline-brand-400 flex w-full items-center justify-between gap-3 rounded-md bg-white/[0.03] px-2.5 py-2 hover:bg-white/[0.08] focus-visible:outline-2 motion-safe:transition-colors"
                  >
                    {content}
                    <span className="text-brand-400 shrink-0 text-xs font-medium">Edit</span>
                  </button>
                ) : (
                  <div className="px-1 py-2">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href={`/${locale}/trainer/schedule?tab=availability`}
        className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
      >
        <span>Open full Schedule &amp; Appointments</span>
        <ChevronRightIcon className="size-3.5" />
      </Link>

      {/* Compact Scroll-Wheel Edit / Add Window Dialog */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingSlot ? 'Edit availability window' : 'Add availability window'}
          onClick={(e) => {
            if (e.target === e.currentTarget && !pending) setModalOpen(false);
          }}
          className="fixed inset-0 z-20 grid place-items-center bg-black/65 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-[22rem] rounded-lg border border-white/10 bg-zinc-900 p-5 text-white shadow-2xl"
          >
            <h4 className="text-base font-semibold text-white">
              {editingSlot ? 'Edit Availability' : 'Add Availability'}
            </h4>

            {message && (
              <p
                role="alert"
                className="mt-3 rounded-md bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
              >
                {message}
              </p>
            )}

            {/* 3-Column Scrollable Wheel Picker (Day / Start / End) */}
            <div className="mt-4">
              <div className="grid grid-cols-[1.35fr_1fr_1fr] gap-2 text-center text-[11px] font-semibold tracking-[0.06em] text-white/45 uppercase">
                <span>Day</span>
                <span>Start</span>
                <span>End</span>
              </div>
              <div className="mt-1 grid grid-cols-[1.35fr_1fr_1fr] gap-2">
                <WheelColumn
                  ariaLabel="Day of week"
                  options={DAY_OPTIONS}
                  value={String(dayOfWeek)}
                  onChange={(v) => setDayOfWeek(Number(v) as DayOfWeek)}
                />
                <WheelColumn
                  ariaLabel="Start hour"
                  options={startOptions}
                  value={startTime}
                  onChange={setStartTime}
                />
                <WheelColumn
                  ariaLabel="End hour"
                  options={endOptions}
                  value={endTime}
                  onChange={setEndTime}
                />
              </div>
              {errors?.endTime && (
                <p className="mt-1 text-center text-xs text-rose-300">{errors.endTime}</p>
              )}
            </div>

            <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
              {branches.length > 0 && (
                <div>
                  <span className={labelCls}>Branch</span>
                  <div className="flex flex-wrap gap-1.5">
                    {branches.map((branch) => (
                      <button
                        key={branch}
                        type="button"
                        aria-pressed={branchName === branch}
                        onClick={() => setBranchName(branch)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          branchName === branch
                            ? 'bg-brand-400/20 text-brand-300'
                            : 'bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {branch}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={isAvailable}
                  onClick={() => setIsAvailable(true)}
                  className={`h-8 rounded-md text-xs font-semibold ${
                    isAvailable
                      ? 'bg-brand-400 text-black'
                      : 'bg-white/[0.06] text-white/75 hover:bg-white/10'
                  }`}
                >
                  Available
                </button>
                <button
                  type="button"
                  aria-pressed={!isAvailable}
                  onClick={() => setIsAvailable(false)}
                  className={`h-8 rounded-md text-xs font-semibold ${
                    !isAvailable
                      ? 'bg-rose-400/20 text-rose-200'
                      : 'bg-white/[0.06] text-white/75 hover:bg-white/10'
                  }`}
                >
                  Blocked / Off
                </button>
              </div>

              <div>
                <label htmlFor={`${id}-note`} className={labelCls}>
                  Note
                </label>
                <input
                  id={`${id}-note`}
                  type="text"
                  maxLength={60}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={isAvailable ? 'e.g. Morning coaching' : 'e.g. Staff training'}
                  className={`${field} h-9 w-full rounded-md px-2.5 text-xs`}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              {editingSlot ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleRemove}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                >
                  Remove
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setModalOpen(false)}
                  className="text-brand-400/80 hover:text-brand-300 rounded-md px-2 py-1 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="text-brand-400 hover:text-brand-300 rounded-md px-2 py-1 text-xs font-semibold disabled:opacity-50"
                >
                  {pending ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
