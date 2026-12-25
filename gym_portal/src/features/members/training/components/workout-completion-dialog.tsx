'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { portalPrimaryButton, portalQuietButton } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CloseIcon } from '@/shared/ui/icons';
import type {
  LoggedExerciseEntry,
  MemberScheduledWorkoutSession,
} from '../types/member-training.types';

export function WorkoutCompletionDialog({
  open,
  session,
  entries,
  pending,
  submitError,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  session: MemberScheduledWorkoutSession | null;
  entries: LoggedExerciseEntry[];
  pending: boolean;
  submitError: string | null;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const noteId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!session) return null;

  const completedCount = entries.filter((entry) => entry.completed).length;
  const totalCount = session.exercises.length;
  const isPartial = completedCount < totalCount;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      className="m-auto w-full max-w-md rounded border border-white/20 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3">
          <div>
            <p className="text-[10px] font-bold tracking-[0.12em] text-brand-400 uppercase">
              Confirm Workout Log (Demo)
            </p>
            <h4 id={titleId} className="mt-1 text-base font-semibold text-white">
              Complete Day {session.dayNumber}: {session.dayTitle}
            </h4>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="grid size-8 place-items-center rounded text-white/65 hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-white/85">
          You marked{' '}
          <span className="font-semibold text-white">
            {completedCount} of {totalCount}
          </span>{' '}
          exercises as completed.
        </p>

        {isPartial && (
          <div
            role="note"
            className="mt-3 flex items-start gap-2.5 rounded border border-amber-300/35 bg-amber-400/10 p-3 text-xs text-amber-100"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-amber-200" />
            <p>
              Incomplete workout: submitting now will record this session as{' '}
              <strong>partially completed</strong>. You can cancel to finish remaining exercises
              first.
            </p>
          </div>
        )}

        <div className="mt-4">
          <label htmlFor={noteId} className="block text-xs font-medium text-white/75">
            Session Note (optional)
          </label>
          <textarea
            id={noteId}
            rows={3}
            disabled={pending}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="How did the weights, energy level, or rest times feel?"
            className="focus-visible:border-brand-400 mt-1.5 w-full rounded border border-white/20 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/45 focus-visible:outline-none"
          />
        </div>

        {submitError && (
          <p
            role="alert"
            className="mt-3 rounded border border-rose-300/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
          >
            {submitError}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            className={`${portalQuietButton} rounded`}
          >
            Keep Training
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onConfirm(note)}
            className={`${portalPrimaryButton} rounded`}
          >
            {pending ? 'Saving log…' : 'Confirm & Save Workout Log'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
