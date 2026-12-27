'use client';

import { useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PlusIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { deleteAvailabilitySlotAction, saveAvailabilitySlotAction } from '../actions';
import { DAY_NAMES, validateAvailabilityInput, WEEKDAY_ORDER } from '../lib/schedule-rules';
import type {
  AvailabilityFieldErrors,
  AvailabilitySlot,
  DayOfWeek,
} from '../types/trainer-schedule.types';
import { primaryButton } from './schedule-status';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

/**
 * Weekly availability editor: displays Monday–Sunday coaching windows clearly distinguished from
 * unavailable / blocked periods, with add, edit, and remove controls.
 */
export function AvailabilityManager({
  locale,
  availability,
  branches,
  onChanged,
}: {
  locale: Locale;
  availability: AvailabilitySlot[];
  branches: string[];
  onChanged: (next: AvailabilitySlot[], notice: string) => void;
}) {
  const formId = useId();
  const [pending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(1);
  const [isAvailable, setIsAvailable] = useState(true);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [branchName, setBranchName] = useState(branches[0] ?? 'Bole Main Branch');
  const [slotLabel, setSlotLabel] = useState('');
  const [errors, setErrors] = useState<AvailabilityFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setDayOfWeek(1);
    setIsAvailable(true);
    setStartTime('09:00');
    setEndTime('12:00');
    setBranchName(branches[0] ?? 'Bole Main Branch');
    setSlotLabel('');
    setErrors(null);
    setMessage(null);
  };

  const startEdit = (slot: AvailabilitySlot) => {
    setEditingId(slot.id);
    setDayOfWeek(slot.dayOfWeek);
    setIsAvailable(slot.isAvailable);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setBranchName(slot.branchName);
    setSlotLabel(slot.label ?? '');
    setErrors(null);
    setMessage(null);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      dayOfWeek,
      startTime,
      endTime,
      branchName,
      isAvailable,
      label: slotLabel,
    };
    const found = validateAvailabilityInput(input, availability, editingId ?? undefined);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage(found.overlap ?? 'Check the time window details.');
      return;
    }

    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveAvailabilitySlotAction({
        locale,
        slotId: editingId,
        input,
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.errors?.overlap ?? result.message);
        return;
      }
      const next = editingId
        ? availability.map((s) => (s.id === editingId ? result.slot : s))
        : [...availability, result.slot];
      onChanged(next, editingId ? 'Availability updated.' : 'Availability window added.');
      resetForm();
    });
  };

  const handleDelete = (slotId: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteAvailabilitySlotAction({ locale, slotId });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      onChanged(
        availability.filter((s) => s.id !== slotId),
        'Availability window removed.'
      );
      if (editingId === slotId) resetForm();
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      {/* Weekly Days List */}
      <div className="space-y-3">
        {WEEKDAY_ORDER.map((dow) => {
          const daySlots = availability
            .filter((s) => s.dayOfWeek === dow)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          return (
            <section
              key={dow}
              aria-labelledby={`day-avail-${dow}`}
              className="border border-white/15 bg-zinc-900/75"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-black/50 px-4 py-2.5">
                <h3
                  id={`day-avail-${dow}`}
                  className="text-xs font-bold tracking-[0.1em] text-white uppercase"
                >
                  {DAY_NAMES[dow]}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setDayOfWeek(dow);
                  }}
                  className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold"
                >
                  <PlusIcon className="size-3.5" />
                  Add slot
                </button>
              </div>

              {daySlots.length === 0 ? (
                <p className="px-4 py-3 text-xs text-white/45">
                  No coaching hours or blocks configured.
                </p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {daySlots.map((slot) => (
                    <li
                      key={slot.id}
                      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                        slot.isAvailable ? 'bg-transparent' : 'bg-black/35'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold ${
                            slot.isAvailable
                              ? 'border-brand-400/35 bg-brand-400/10 text-brand-300'
                              : 'border-dashed border-amber-300/40 bg-amber-400/10 text-amber-200'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${
                              slot.isAvailable ? 'bg-brand-400' : 'bg-amber-300'
                            }`}
                          />
                          {slot.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                        <span className="font-mono text-sm font-semibold text-white">
                          {slot.startTime} – {slot.endTime}
                        </span>
                        <span className="text-xs text-white/65">
                          · {slot.branchName}
                          {slot.label ? ` · ${slot.label}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => startEdit(slot)}
                          className="border border-white/20 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/10"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDelete(slot.id)}
                          className="border border-white/15 px-2.5 py-1 text-xs font-semibold text-white/70 hover:border-rose-300/50 hover:text-rose-200"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {/* Add / Edit Availability Form */}
      <form
        onSubmit={handleSave}
        aria-labelledby={`${formId}-heading`}
        className="border border-white/15 bg-black/65 p-5 lg:sticky lg:top-20"
      >
        <h3 id={`${formId}-heading`} className="text-base font-semibold text-white">
          {editingId ? 'Edit Time Window' : 'Add Availability or Block'}
        </h3>
        <p className="mt-0.5 text-xs text-white/60">
          Set open coaching hours or mark unavailable blocks across your weekly schedule.
        </p>

        {message && (
          <p
            role="alert"
            className="mt-3 border-l-4 border-rose-400 bg-rose-400/10 px-3 py-2 text-xs"
          >
            {message}
          </p>
        )}

        <div className="mt-4 space-y-3.5">
          <fieldset>
            <legend className={labelCls}>Slot Type</legend>
            <div className="grid grid-cols-2">
              <label
                className={`flex h-9 cursor-pointer items-center justify-center border text-xs font-semibold ${
                  isAvailable
                    ? 'border-brand-400 bg-brand-400 text-black'
                    : 'border-white/20 bg-black/40 text-white/75'
                }`}
              >
                <input
                  type="radio"
                  name="slotType"
                  checked={isAvailable}
                  onChange={() => setIsAvailable(true)}
                  className="sr-only"
                />
                Available
              </label>
              <label
                className={`flex h-9 cursor-pointer items-center justify-center border text-xs font-semibold ${
                  !isAvailable
                    ? 'border-amber-300 bg-amber-300 text-black'
                    : 'border-white/20 bg-black/40 text-white/75'
                }`}
              >
                <input
                  type="radio"
                  name="slotType"
                  checked={!isAvailable}
                  onChange={() => setIsAvailable(false)}
                  className="sr-only"
                />
                Unavailable
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${formId}-day`} className={labelCls}>
              Day of Week
            </label>
            <select
              id={`${formId}-day`}
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value) as DayOfWeek)}
              className={`${field} w-full px-3`}
            >
              {WEEKDAY_ORDER.map((dow) => (
                <option key={dow} value={dow} className="bg-zinc-900">
                  {DAY_NAMES[dow]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`${formId}-start`} className={labelCls}>
                Start Time
              </label>
              <input
                id={`${formId}-start`}
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`${field} w-full px-2.5`}
              />
            </div>
            <div>
              <label htmlFor={`${formId}-end`} className={labelCls}>
                End Time
              </label>
              <input
                id={`${formId}-end`}
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={`${field} w-full px-2.5`}
              />
            </div>
            {(errors?.startTime || errors?.endTime) && (
              <p className="col-span-2 text-xs text-rose-200">
                {errors.startTime ?? errors.endTime}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-branch`} className={labelCls}>
              Branch
            </label>
            <select
              id={`${formId}-branch`}
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className={`${field} w-full px-3`}
            >
              {branches.map((b) => (
                <option key={b} value={b} className="bg-zinc-900">
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${formId}-label`} className={labelCls}>
              Label (optional)
            </label>
            <input
              id={`${formId}-label`}
              value={slotLabel}
              maxLength={80}
              onChange={(e) => setSlotLabel(e.target.value)}
              placeholder={isAvailable ? 'e.g. Morning Coaching' : 'e.g. Admin & Notes'}
              className={`${field} w-full px-3`}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button type="submit" disabled={pending} className={`${primaryButton} flex-1`}>
              {pending ? 'Saving…' : editingId ? 'Save Changes' : 'Add Window'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} disabled={pending} className={quietButton}>
                Cancel
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
