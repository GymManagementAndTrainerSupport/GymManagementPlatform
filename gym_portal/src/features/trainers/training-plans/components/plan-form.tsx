'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon, PlusIcon, SparklesIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { saveDraftEditAction, savePlanAction } from '../actions';
import { LIMITS, hasErrors, validatePlanInput } from '../lib/plan-rules';
import type { AiDraft } from '../types/ai-drafts.types';
import type {
  PlanFieldErrors,
  PlanMemberOption,
  WorkoutPlan,
  WorkoutPlanInput,
} from '../types/training-plans.types';
import { primaryButton } from './plan-status';

type Row = {
  key: string;
  day: number;
  exercise: string;
  sets: string;
  reps: string;
  rest: string;
  notes: string;
};

let keySeq = 0;
const newKey = () => `row-${++keySeq}`;
const emptyRow = (day: number): Row => ({
  key: newKey(),
  day,
  exercise: '',
  sets: '3',
  reps: '10',
  rest: '60',
  notes: '',
});

const toRows = (plan: Pick<WorkoutPlan, 'exercises'> | null): Row[] =>
  plan
    ? plan.exercises.map((e) => ({
        key: newKey(),
        day: e.day,
        exercise: e.exercise,
        sets: String(e.sets),
        reps: e.reps,
        rest: e.restSeconds === null ? '' : String(e.restSeconds),
        notes: e.notes ?? '',
      }))
    : [emptyRow(1)];

const toInput = (memberId: string, title: string, goal: string, rows: Row[]): WorkoutPlanInput => ({
  memberId,
  title,
  goal,
  exercises: rows.map((row) => ({
    day: row.day,
    exercise: row.exercise,
    sets: row.sets.trim() === '' ? NaN : Number(row.sets),
    reps: row.reps,
    restSeconds: row.rest.trim() === '' ? null : Number(row.rest),
    notes: row.notes.trim() ? row.notes : null,
  })),
});

const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

/**
 * Create or edit a workout plan: member, title, goal and exercises by day (FR-TRN-04). New plans
 * are saved as a draft or activated; edits keep the plan's status (a draft can be activated).
 */
export function PlanForm({
  locale,
  members,
  plan,
  defaultMemberId,
  draft = null,
}: {
  locale: Locale;
  members: PlanMemberOption[];
  /** The plan being edited; null when creating. */
  plan: WorkoutPlan | null;
  defaultMemberId?: string | null;
  /** An AI draft being edited before review: its member is fixed and it stays a draft. */
  draft?: AiDraft | null;
}) {
  const source = draft ?? plan;
  const id = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [memberId, setMemberId] = useState(
    source?.memberId ?? (members.some((m) => m.id === defaultMemberId) ? defaultMemberId! : '')
  );
  const [title, setTitle] = useState(source?.title ?? '');
  const [goal, setGoal] = useState(source?.goal ?? '');
  const [rows, setRows] = useState<Row[]>(() => toRows(source));
  const [errors, setErrors] = useState<PlanFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const days = [...new Set(rows.map((r) => r.day))].sort((a, b) => a - b);
  const update = (key: string, patch: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const remove = (key: string) => setRows((current) => current.filter((row) => row.key !== key));
  const nextDay = [1, 2, 3, 4, 5, 6, 7].find((d) => !days.includes(d));
  const base = `/${locale}/trainer/training-plans`;
  const cancelHref = draft ? `${base}/ai-drafts/${draft.id}` : plan ? `${base}/${plan.id}` : base;

  const submit = (activate: boolean) => {
    const input = toInput(memberId, title, goal, rows);
    const found = validatePlanInput(input);
    if (hasErrors(found)) {
      setErrors(found);
      setMessage('Some details need attention.');
      return;
    }
    setErrors(null);
    setMessage(null);
    startTransition(async () => {
      const result = draft
        ? await saveDraftEditAction({ locale, draftId: draft.id, input })
        : await savePlanAction({ locale, planId: plan?.id, input, activate });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      router.push(draft ? cancelHref : `${base}/${'planId' in result ? result.planId : ''}`);
      router.refresh();
    });
  };

  const fieldError = (text?: string) =>
    text ? <p className="mt-1.5 text-sm text-rose-200">{text}</p> : null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
      className="py-1 text-white sm:py-2"
    >
      <Link
        href={cancelHref}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← {draft ? 'Back to draft' : plan ? 'Back to plan' : 'Training Plans'}
      </Link>
      <h2 className="font-heading mb-1 text-3xl font-semibold tracking-[0.02em] uppercase sm:text-4xl">
        {draft ? 'Edit AI Draft' : plan ? 'Edit Workout Plan' : 'Create Workout Plan'}
      </h2>
      <p className="mb-6 text-sm text-white/80">
        {draft
          ? 'Your edits stay in the draft. Nothing reaches the member until you approve it.'
          : plan
            ? 'Changes apply to the plan as it is. Members only see active plans.'
            : 'Build a plan for one of your assigned members. Save it as a draft until it’s ready.'}
      </p>

      {!plan && !draft && (
        <Link
          href={`${base}/generate?${new URLSearchParams({ ...(memberId ? { member: memberId } : {}), from: 'new' }).toString()}`}
          className="focus-visible:outline-brand-400 border-l-brand-400 mb-5 flex items-center gap-3 border border-l-2 border-white/15 bg-black/60 px-4 py-3 hover:bg-black/75 focus-visible:outline-2"
        >
          <SparklesIcon className="text-brand-400 size-4 shrink-0" />
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-semibold">Let AI draft it</span>
            <span className="block text-xs text-white/60 sm:inline sm:before:content-['_·_']">
              From the member’s fitness profile, their branch’s equipment and your constraints.
            </span>
          </span>
          <span className="text-brand-400 text-xs font-semibold">Generate with AI →</span>
        </Link>
      )}

      {message && (
        <p
          role="alert"
          className="mb-5 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          {message}
        </p>
      )}

      <section className="mb-5 grid gap-4 border border-white/15 bg-zinc-900/75 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-member`} className={label}>
            Member
          </label>
          <select
            disabled={!!draft}
            id={`${id}-member`}
            value={memberId}
            onChange={(event) => setMemberId(event.target.value)}
            aria-invalid={errors?.memberId ? true : undefined}
            className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400 sm:w-1/2`}
          >
            <option value="" className="bg-zinc-900">
              Choose an assigned member
            </option>
            {members.map((member) => (
              <option key={member.id} value={member.id} className="bg-zinc-900">
                {member.fullName}
              </option>
            ))}
          </select>
          {fieldError(errors?.memberId)}
        </div>
        <div>
          <label htmlFor={`${id}-title`} className={label}>
            Plan title
          </label>
          <input
            id={`${id}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={LIMITS.title}
            placeholder="e.g. Upper/Lower Strength Split"
            aria-invalid={errors?.title ? true : undefined}
            className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
          />
          {fieldError(errors?.title)}
        </div>
        <div>
          <label htmlFor={`${id}-goal`} className={label}>
            Goal
          </label>
          <input
            id={`${id}-goal`}
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            maxLength={LIMITS.goal}
            placeholder="e.g. Build strength"
            aria-invalid={errors?.goal ? true : undefined}
            className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
          />
          {fieldError(errors?.goal)}
        </div>
      </section>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">
          Exercises <span className="text-white/60">({rows.length})</span>
        </h3>
        {nextDay && (
          <button
            type="button"
            onClick={() => setRows((r) => [...r, emptyRow(nextDay)])}
            className={quietButton}
          >
            <PlusIcon className="size-4" />
            Add day {nextDay}
          </button>
        )}
      </div>
      {fieldError(errors?.exercises)}

      <div className="grid gap-4">
        {days.map((day) => (
          <section
            key={day}
            aria-label={`Day ${day}`}
            className="border border-white/15 bg-zinc-900/75"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-black/60 px-4 py-2.5">
              <h4 className="text-brand-400 text-xs font-bold tracking-[0.14em] uppercase">
                Day {day}
              </h4>
              <button
                type="button"
                onClick={() => setRows((r) => [...r, emptyRow(day)])}
                className="text-brand-400 hover:text-brand-300 inline-flex min-h-9 items-center gap-1 text-xs font-semibold"
              >
                <PlusIcon className="size-3.5" />
                Add exercise
              </button>
            </div>
            <ul className="divide-y divide-white/10">
              {rows.map((row, index) =>
                row.day !== day ? null : (
                  <li
                    key={row.key}
                    className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,2.2fr)_4.5rem_6rem_5.5rem_minmax(0,1.6fr)_2.5rem] sm:items-start"
                  >
                    <input
                      aria-label={`Day ${day} exercise ${index + 1} name`}
                      value={row.exercise}
                      onChange={(e) => update(row.key, { exercise: e.target.value })}
                      maxLength={LIMITS.exercise}
                      placeholder="Exercise"
                      className={`${field} w-full px-3`}
                    />
                    <input
                      aria-label="Sets"
                      inputMode="numeric"
                      value={row.sets}
                      onChange={(e) =>
                        update(row.key, { sets: e.target.value.replace(/[^0-9]/g, '') })
                      }
                      placeholder="Sets"
                      className={`${field} w-full px-3`}
                    />
                    <input
                      aria-label="Reps"
                      value={row.reps}
                      onChange={(e) => update(row.key, { reps: e.target.value })}
                      maxLength={LIMITS.reps}
                      placeholder="Reps"
                      className={`${field} w-full px-3`}
                    />
                    <input
                      aria-label="Rest in seconds"
                      inputMode="numeric"
                      value={row.rest}
                      onChange={(e) =>
                        update(row.key, { rest: e.target.value.replace(/[^0-9]/g, '') })
                      }
                      placeholder="Rest (s)"
                      className={`${field} w-full px-3`}
                    />
                    <input
                      aria-label="Notes"
                      value={row.notes}
                      onChange={(e) => update(row.key, { notes: e.target.value })}
                      maxLength={LIMITS.notes}
                      placeholder="Notes (optional)"
                      className={`${field} w-full px-3`}
                    />
                    <button
                      type="button"
                      onClick={() => remove(row.key)}
                      aria-label={`Remove ${row.exercise || 'exercise'}`}
                      className="focus-visible:outline-brand-400 grid size-10 place-items-center border border-white/15 text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
                    >
                      <CloseIcon className="size-4" />
                    </button>
                    {errors?.rows?.[index] && (
                      <p className="text-sm text-rose-200 sm:col-span-6">{errors.rows[index]}</p>
                    )}
                  </li>
                )
              )}
            </ul>
          </section>
        ))}
        {rows.length === 0 && (
          <p className="border border-dashed border-white/20 px-4 py-8 text-center text-sm text-white/60">
            No exercises yet. Add a day to start.
          </p>
        )}
      </div>
      <p className="mt-2 text-xs text-white/50">
        Sets 1–20 · reps as you write them (10, 8–12, 45 s) · rest in seconds.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-5">
        <Link href={cancelHref} className={quietButton}>
          Cancel
        </Link>
        {draft ? (
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? 'Saving…' : 'Save draft changes'}
          </button>
        ) : plan ? (
          <>
            <button
              type="submit"
              disabled={pending}
              className={plan.status === 'DRAFT' ? quietButton : primaryButton}
            >
              {pending ? 'Saving…' : 'Save changes'}
            </button>
            {plan.status === 'DRAFT' && (
              <button
                type="button"
                disabled={pending}
                onClick={() => submit(true)}
                className={primaryButton}
              >
                Save and activate
              </button>
            )}
          </>
        ) : (
          <>
            <button type="submit" disabled={pending} className={quietButton}>
              {pending ? 'Saving…' : 'Save as draft'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => submit(true)}
              className={primaryButton}
            >
              Save and activate
            </button>
          </>
        )}
      </div>
    </form>
  );
}
