'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
} from '@/shared/layout/portal/portal-styles';
import { CheckCheckIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatRestDuration } from '@/shared/utils/format-duration';
import type {
  LoggedExerciseEntry,
  MemberScheduledWorkoutSession,
  MemberWorkoutLogRecord,
} from '../types/member-training.types';
import { SESSION_STATUS_META } from './workout-schedule-section';

function buildInitialEntries(
  session: MemberScheduledWorkoutSession,
  existingLog: MemberWorkoutLogRecord | null
): LoggedExerciseEntry[] {
  if (existingLog) return existingLog.exercises;

  return session.exercises.map((ex) => ({
    exerciseId: ex.id,
    exerciseName: ex.name,
    completed: false,
    actualSets: ex.targetSets,
    actualReps: ex.targetReps,
    actualWeightKg: ex.targetWeightKg,
  }));
}

export function WorkoutDetailsSection({
  locale,
  session,
  existingLog,
  onOpenCompletionModal,
}: {
  locale: Locale;
  session: MemberScheduledWorkoutSession | null;
  existingLog: MemberWorkoutLogRecord | null;
  onOpenCompletionModal: (entries: LoggedExerciseEntry[]) => void;
}) {
  const [entries, setEntries] = useState<LoggedExerciseEntry[]>(() =>
    session ? buildInitialEntries(session, existingLog) : []
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!session) {
    return (
      <section
        aria-labelledby="workout-details-heading"
        className={`${portalGlassPanel} rounded p-6 text-center`}
      >
        <h3 id="workout-details-heading" className="text-base font-semibold text-white">
          Select a workout day
        </h3>
        <p className="mt-1 text-xs text-white/65">
          Choose any scheduled workout from the weekly schedule above to view exercises and log your
          session.
        </p>
      </section>
    );
  }

  const isLockedCompleted = Boolean(existingLog || session.status === 'COMPLETED');
  const activeEntries = existingLog ? existingLog.exercises : entries;
  const completedCount = activeEntries.filter((entry) => entry.completed).length;
  const totalExercises = session.exercises.length;
  const statusMeta = SESSION_STATUS_META[session.status];

  const updateEntry = (
    exerciseId: string,
    patch: Partial<
      Pick<LoggedExerciseEntry, 'completed' | 'actualSets' | 'actualReps' | 'actualWeightKg'>
    >
  ) => {
    if (isLockedCompleted) return;
    setValidationError(null);
    setEntries((prev) =>
      prev.map((entry) => (entry.exerciseId === exerciseId ? { ...entry, ...patch } : entry))
    );
  };

  const handleCompleteClick = () => {
    if (isLockedCompleted) return;
    if (completedCount === 0) {
      setValidationError('Mark at least one exercise as completed before submitting your workout.');
      return;
    }
    setValidationError(null);
    onOpenCompletionModal(activeEntries);
  };

  return (
    <section aria-labelledby="workout-details-heading" className="text-white">
      {/* Session Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-brand-400 text-xs font-bold tracking-[0.08em] uppercase">
              Day {session.dayNumber}
            </span>
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <h3 id="workout-details-heading" className="mt-1 text-xl font-semibold text-white">
            {session.dayTitle}
          </h3>
          <p className="mt-0.5 text-xs text-white/70">
            {formatShortDate(session.scheduledDate, locale)}
            {session.startTime ? ` · Scheduled ${session.startTime}` : ''} · {session.focusSummary}
          </p>
        </div>

        <p className="text-xs font-medium text-white/75 tabular-nums">
          {completedCount} of {totalExercises} exercises done
        </p>
      </div>

      {/* Already-logged confirmation banner */}
      {existingLog && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/15 mt-4 flex flex-wrap items-start justify-between gap-3 rounded border p-4 text-xs text-white"
        >
          <div className="flex items-start gap-2.5">
            <CheckCheckIcon className="text-brand-300 mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">
                {existingLog.completionState === 'COMPLETED'
                  ? 'Workout completed and logged'
                  : 'Workout logged as partially completed'}
              </p>
              <p className="mt-0.5 text-white/80">
                Recorded on {formatShortDate(existingLog.completedAt, locale)} (mock training
                history). Duplicate submissions are locked.
              </p>
              {existingLog.note && (
                <p className="mt-1.5 text-white/90 italic">&ldquo;{existingLog.note}&rdquo;</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Exercise List */}
      <div className="mt-5 space-y-3">
        {session.exercises.map((exercise, index) => {
          const entry = activeEntries.find((item) => item.exerciseId === exercise.id) ?? {
            exerciseId: exercise.id,
            exerciseName: exercise.name,
            completed: false,
            actualSets: exercise.targetSets,
            actualReps: exercise.targetReps,
            actualWeightKg: exercise.targetWeightKg,
          };

          return (
            <div
              key={exercise.id}
              className={`rounded p-4 motion-safe:transition-colors ${
                entry.completed
                  ? 'border-brand-400/45 bg-brand-400/15 border text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] backdrop-blur-md'
                  : portalGlassPanel
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                {/* Left: Checkbox + Instructions */}
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    id={`ex-check-${exercise.id}`}
                    type="checkbox"
                    checked={entry.completed}
                    disabled={isLockedCompleted}
                    onChange={(event) =>
                      updateEntry(exercise.id, { completed: event.target.checked })
                    }
                    className="accent-brand-400 mt-1 size-4 shrink-0 cursor-pointer disabled:cursor-default"
                  />

                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`ex-check-${exercise.id}`}
                      className={`block text-sm font-semibold ${
                        entry.completed ? 'text-brand-200 line-through' : 'text-white'
                      }`}
                    >
                      {index + 1}. {exercise.name}
                    </label>

                    <p className="mt-1 text-xs text-white/75 tabular-nums">
                      Target:{' '}
                      <span className="font-medium text-white">{exercise.targetSets} sets</span>
                      {' × '}
                      <span className="font-medium text-white">{exercise.targetReps}</span>
                      {exercise.targetWeightKg !== null && (
                        <>
                          {' · '}
                          <span className="font-medium text-white">
                            {exercise.targetWeightKg} kg
                          </span>
                        </>
                      )}
                      {exercise.targetDurationLabel && exercise.targetWeightKg === null && (
                        <> · {exercise.targetDurationLabel}</>
                      )}
                      {' · '}
                      Rest {formatRestDuration(exercise.restSeconds)}
                    </p>

                    {exercise.instructions && (
                      <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                        {exercise.instructions}
                      </p>
                    )}

                    {exercise.mediaUrl && exercise.mediaType === 'image' && (
                      <div className="mt-2.5 overflow-hidden rounded border border-white/15 bg-black/40">
                        <Image
                          src={exercise.mediaUrl}
                          alt={`${exercise.name} demonstration`}
                          width={240}
                          height={140}
                          className="h-28 w-auto object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Actual workout values (FR-PRG-03) */}
                <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-72">
                  <div>
                    <label
                      htmlFor={`sets-${exercise.id}`}
                      className="block text-[10px] font-medium tracking-wider text-white/55 uppercase"
                    >
                      Sets
                    </label>
                    <input
                      id={`sets-${exercise.id}`}
                      type="number"
                      min={0}
                      max={30}
                      disabled={isLockedCompleted}
                      value={entry.actualSets}
                      onChange={(event) =>
                        updateEntry(exercise.id, {
                          actualSets: Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                      className={`${portalField} mt-1 h-9 w-full rounded px-2 text-xs tabular-nums disabled:opacity-65`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`reps-${exercise.id}`}
                      className="block text-[10px] font-medium tracking-wider text-white/55 uppercase"
                    >
                      Reps / Time
                    </label>
                    <input
                      id={`reps-${exercise.id}`}
                      type="text"
                      disabled={isLockedCompleted}
                      value={entry.actualReps}
                      onChange={(event) =>
                        updateEntry(exercise.id, { actualReps: event.target.value })
                      }
                      className={`${portalField} mt-1 h-9 w-full rounded px-2 text-xs disabled:opacity-65`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`weight-${exercise.id}`}
                      className="block text-[10px] font-medium tracking-wider text-white/55 uppercase"
                    >
                      Weight (kg)
                    </label>
                    <input
                      id={`weight-${exercise.id}`}
                      type="number"
                      min={0}
                      max={500}
                      step="0.5"
                      placeholder="BW"
                      disabled={isLockedCompleted}
                      value={entry.actualWeightKg ?? ''}
                      onChange={(event) =>
                        updateEntry(exercise.id, {
                          actualWeightKg:
                            event.target.value === ''
                              ? null
                              : Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                      className={`${portalField} mt-1 h-9 w-full rounded px-2 text-xs tabular-nums disabled:opacity-65`}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion Action Bar */}
      {!isLockedCompleted && (
        <div className="mt-5 border-t border-white/15 pt-4">
          {validationError && (
            <p
              role="alert"
              className="mb-3 rounded border border-rose-300/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              {validationError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-white/70">
              {completedCount === totalExercises
                ? 'All prescribed exercises checked — ready to record your workout.'
                : `${completedCount} of ${totalExercises} exercises checked. Check exercises as you complete them.`}
            </p>

            <button
              type="button"
              onClick={handleCompleteClick}
              className={`${portalPrimaryButton} rounded`}
            >
              Complete Workout
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
