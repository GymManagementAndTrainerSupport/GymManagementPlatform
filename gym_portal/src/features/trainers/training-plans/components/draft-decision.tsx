'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { field, quietButton } from '../../members/components/styles';
import { approveDraftAction, rejectDraftAction } from '../actions';
import type { AiDraft } from '../types/ai-drafts.types';
import { primaryButton } from './plan-status';

/**
 * The trainer's decision on an AI draft. Approving is the only way a draft becomes a plan (or
 * changes one); rejecting keeps the member's current plan as it is.
 */
export function DraftDecision({
  locale,
  draft,
  targetEditable,
}: {
  locale: Locale;
  draft: AiDraft;
  targetEditable: boolean;
}) {
  const router = useRouter();
  const reasonId = useId();
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const base = `/${locale}/trainer/training-plans`;

  const run = (
    call: () => ReturnType<typeof approveDraftAction>,
    after: (planId: string | null) => string
  ) =>
    startTransition(async () => {
      setError(null);
      const result = await call();
      if (!result.ok) {
        setError(result.message);
        router.refresh();
        return;
      }
      router.push(after(result.planId));
      router.refresh();
    });

  const approve = (activate: boolean) =>
    run(
      () => approveDraftAction({ locale, draftId: draft.id, activate }),
      (planId) => (planId ? `${base}/${planId}` : `${base}/ai-drafts`)
    );
  const reject = () =>
    run(
      () => rejectDraftAction({ locale, draftId: draft.id, reason }),
      () => `${base}/ai-drafts`
    );

  if (rejecting) {
    return (
      <div className="grid gap-3">
        <label
          htmlFor={reasonId}
          className="text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase"
        >
          Reason (optional)
        </label>
        <textarea
          id={reasonId}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          rows={3}
          placeholder="e.g. Too much running volume for her current level"
          className={`${field} h-auto w-full px-3 py-2`}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={reject}
            className={`${quietButton} border-rose-300/50`}
          >
            {pending ? 'Rejecting…' : 'Reject draft'}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting(false)}
            className={quietButton}
          >
            Cancel
          </button>
        </div>
        <p className="text-xs text-white/55">
          {draft.kind === 'PLAN_CHANGE'
            ? 'The current plan stays as it is.'
            : 'No plan is created.'}
        </p>
        {error && (
          <p role="alert" className="text-sm text-rose-200">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {draft.kind === 'NEW_PLAN' ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => approve(true)}
              className={primaryButton}
            >
              {pending ? 'Approving…' : 'Approve and activate'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => approve(false)}
              className={quietButton}
            >
              Approve as plan draft
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={pending || !targetEditable}
            onClick={() => approve(false)}
            className={primaryButton}
          >
            {pending ? 'Applying…' : 'Approve change'}
          </button>
        )}
        <Link href={`${base}/ai-drafts/${draft.id}/edit`} className={quietButton}>
          Edit draft
        </Link>
        <button
          type="button"
          disabled={pending}
          onClick={() => setRejecting(true)}
          className={quietButton}
        >
          Reject
        </button>
      </div>
      <p className="text-xs text-white/55">
        {draft.kind === 'NEW_PLAN'
          ? 'Approve and activate makes it visible to the member. As a plan draft, it stays hidden until you activate it.'
          : targetEditable
            ? 'Approving replaces the plan’s exercises with these. The plan keeps its status.'
            : 'The plan this change is for can no longer be changed, so the change can’t be approved.'}
      </p>
      {error && (
        <p role="alert" className="text-sm text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
