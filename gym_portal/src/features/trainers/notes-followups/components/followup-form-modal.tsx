'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { saveFollowUpAction } from '../actions';
import { NOTES_LIMITS, validateFollowUpInput } from '../lib/notes-followups-rules';
import type {
  FollowUpFieldErrors,
  FollowUpTask,
  NotesMemberOption,
} from '../types/notes-followups.types';
import { primaryButton } from './notes-status';

const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

/** Dialog form for creating or editing a trainer follow-up reminder (uses clickable member pills). */
export function FollowUpFormModal({
  locale,
  members,
  editing,
  todayDate,
  defaultMemberId,
  onClose,
  onSaved,
}: {
  locale: Locale;
  members: NotesMemberOption[];
  editing: FollowUpTask | null;
  todayDate: string;
  defaultMemberId?: string;
  onClose: () => void;
  onSaved: (task: FollowUpTask, isEdit: boolean) => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  const [memberId, setMemberId] = useState(
    editing?.memberId ??
      (defaultMemberId && members.some((m) => m.id === defaultMemberId)
        ? defaultMemberId
        : (members[0]?.id ?? ''))
  );
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? todayDate);
  const [reason, setReason] = useState(editing?.reason ?? '');
  const [errors, setErrors] = useState<FollowUpFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validateFollowUpInput({ memberId, dueDate, reason });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage('Check the follow-up details.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveFollowUpAction({
        locale,
        followUpId: editing?.id ?? null,
        input: { memberId, dueDate, reason },
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      onSaved(result.followUp, !!editing);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="font-display border-t-brand-400 m-auto mb-0 w-full max-w-none border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/65 backdrop:backdrop-blur-sm sm:mb-auto sm:w-[calc(100%-2rem)] sm:max-w-lg"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
        <div>
          <h3 id={`${id}-title`} className="text-lg font-semibold text-white">
            {editing ? 'Edit Follow-up Task' : 'New Follow-up Task'}
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            Track an action item and follow-up date for one of your assigned members.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close follow-up form"
          className="grid size-9 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4 p-5">
        {message && (
          <p role="alert" className="border-l-4 border-rose-400 bg-rose-400/10 px-3 py-2 text-xs">
            {message}
          </p>
        )}

        <div>
          <span className={label}>Assigned Member</span>
          {editing ? (
            <p className="border border-white/15 bg-black/40 px-3 py-2 text-sm text-white">
              {editing.memberName}{' '}
              <span className="text-brand-400 ml-1 font-mono text-xs">{editing.memberCode}</span>
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={memberId === m.id}
                  onClick={() => setMemberId(m.id)}
                  className={`h-8 border px-2.5 text-xs font-semibold motion-safe:transition-colors ${
                    memberId === m.id
                      ? 'border-brand-400 bg-brand-400 text-black'
                      : 'border-white/20 bg-zinc-900/75 text-white/80 hover:bg-white/10'
                  }`}
                >
                  {m.fullName}
                </button>
              ))}
            </div>
          )}
          {errors?.memberId && <p className="mt-1 text-xs text-rose-200">{errors.memberId}</p>}
        </div>

        <div>
          <label htmlFor={`${id}-date`} className={label}>
            Follow-up Date
          </label>
          <input
            id={`${id}-date`}
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={`${field} w-full px-3 sm:w-1/2`}
          />
          {errors?.dueDate && <p className="mt-1 text-xs text-rose-200">{errors.dueDate}</p>}
        </div>

        <div>
          <label htmlFor={`${id}-reason`} className={label}>
            Action Required
          </label>
          <textarea
            id={`${id}-reason`}
            rows={3}
            maxLength={NOTES_LIMITS.reasonMax}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Check in on knee comfort after new conditioning routine..."
            className="focus-visible:border-brand-400 w-full border border-white/20 bg-black/40 p-3 text-sm text-white placeholder:text-white/45 focus-visible:outline-none"
          />
          {errors?.reason && <p className="mt-1 text-xs text-rose-200">{errors.reason}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
          <button type="button" onClick={onClose} disabled={pending} className={quietButton}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending || members.length === 0}
            className={primaryButton}
          >
            {pending ? 'Saving…' : editing ? 'Save Changes' : 'Create Follow-up'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
