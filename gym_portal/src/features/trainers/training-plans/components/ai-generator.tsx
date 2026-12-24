'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CheckIcon, SparklesIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import {
  generateDraftAction,
  loadGeneratorContextAction,
  type GeneratorContextResult,
} from '../actions';
import type {
  GenerateDraftResult,
  GeneratorContext,
  SimulatedOutcome,
  TrainerConstraints,
} from '../types/ai-generator.types';
import type { PlanMemberOption } from '../types/training-plans.types';
import { primaryButton } from './plan-status';

const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';
const panel = 'border border-white/15 bg-zinc-900/75 p-5';
const LEVELS = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
} as const;
const CATEGORY = {
  FREE_WEIGHTS: 'Free weights',
  MACHINES: 'Machines',
  CARDIO: 'Cardio',
  BODYWEIGHT: 'Bodyweight',
  FUNCTIONAL: 'Functional',
} as const;
const MISSING = {
  goal: 'goal',
  experienceLevel: 'experience level',
  availableDays: 'available days',
} as const;

/** What the page shows while the backend works (the steps the real request goes through). */
const STEPS = [
  'Request sent to the backend',
  'Backend loads the fitness profile and branch equipment',
  'AI drafts the plan',
  'Backend validates the AI’s output and saves a draft',
];

const defaultConstraints = (context: GeneratorContext | null): TrainerConstraints => ({
  trainingDays: Math.min(context?.profile.availableDays ?? 3, 5),
  maxMinutes: null,
  intensity: 'MODERATE',
  focus: '',
  avoid: '',
});

/**
 * AI Workout Plan Generator (FR-AI-07), simulated: choose an assigned member, check the inputs the
 * backend will use, set constraints, generate. The result is a draft that opens in AI Draft Review;
 * nothing reaches the member before the trainer approves it.
 */
export function AiGenerator({
  locale,
  members,
  initial,
  samples,
  backToNew = false,
}: {
  locale: Locale;
  members: PlanMemberOption[];
  /** Preloaded when a member was chosen in the link (?member=). */
  initial: { memberId: string; result: GeneratorContextResult } | null;
  /** Development sample data is on: show the AI payload preview and outcome simulation. */
  samples: boolean;
  /** True when opened from /training-plans/new so the back link returns there. */
  backToNew?: boolean;
}) {
  const id = useId();
  const router = useRouter();
  const [memberId, setMemberId] = useState(initial?.memberId ?? '');
  const [loaded, setLoaded] = useState<GeneratorContextResult | null>(initial?.result ?? null);
  const [loading, startLoading] = useTransition();
  const context = loaded?.ok ? loaded.context : null;
  const [constraints, setConstraints] = useState<TrainerConstraints>(() =>
    defaultConstraints(context)
  );
  const [simulate, setSimulate] = useState<SimulatedOutcome>('success');
  const [generating, startGenerating] = useTransition();
  const [step, setStep] = useState(0);
  const [failure, setFailure] = useState<Extract<GenerateDraftResult, { ok: false }> | null>(null);
  const [showPayload, setShowPayload] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    []
  );

  const set = <K extends keyof TrainerConstraints>(key: K, value: TrainerConstraints[K]) =>
    setConstraints((current) => ({ ...current, [key]: value }));

  const chooseMember = (next: string) => {
    setMemberId(next);
    setFailure(null);
    setLoaded(null);
    if (!next) return;
    startLoading(async () => {
      const result = await loadGeneratorContextAction({ locale, memberId: next });
      setLoaded(result);
      if (result.ok) setConstraints(defaultConstraints(result.context));
    });
  };

  const refreshPayload = () =>
    startLoading(async () => {
      if (memberId) setLoaded(await loadGeneratorContextAction({ locale, memberId, constraints }));
    });

  const generate = () => {
    setFailure(null);
    setStep(0);
    timer.current = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900);
    startGenerating(async () => {
      const result = await generateDraftAction({ locale, memberId, constraints, simulate });
      if (timer.current) clearInterval(timer.current);
      if (result.ok) {
        setStep(STEPS.length);
        router.push(`/${locale}/trainer/training-plans/ai-drafts/${result.draftId}`);
        return;
      }
      setFailure(result);
    });
  };

  const profile = context?.profile;
  const days = profile?.availableDays ?? 7;
  const ready =
    !!context && context.missing.length === 0 && context.usage.used < context.usage.limit;
  const request = { memberId, constraints };

  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={
          backToNew
            ? `/${locale}/trainer/training-plans/new`
            : `/${locale}/trainer/training-plans`
        }
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← {backToNew ? 'Create Workout Plan' : 'Training Plans'}
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-3xl font-semibold tracking-[0.02em] uppercase sm:text-4xl">
            Generate with AI
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-white/80">
            The AI drafts a workout plan from the member’s fitness profile, their branch’s equipment
            and your constraints. You review the draft before anything reaches the member.
          </p>
        </div>
        {context && (
          <p className="text-xs text-white/60">
            AI requests this month:{' '}
            <span className="font-semibold text-white">
              {context.usage.used} of {context.usage.limit}
            </span>
          </p>
        )}
      </div>

      <section className={`${panel} mb-4`}>
        <label htmlFor={`${id}-member`} className={label}>
          1 · Member
        </label>
        <select
          id={`${id}-member`}
          value={memberId}
          disabled={generating}
          onChange={(event) => chooseMember(event.target.value)}
          className={`${field} w-full px-3 sm:w-1/2`}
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
        {loading && !context && (
          <p className="mt-3 text-sm text-white/60">Loading the member’s details…</p>
        )}
        {loaded && !loaded.ok && (
          <p role="alert" className="mt-3 text-sm text-rose-200">
            {loaded.message}
          </p>
        )}
      </section>

      {context && profile && (
        <>
          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <section className={panel} aria-labelledby={`${id}-profile`}>
              <h3 id={`${id}-profile`} className={label}>
                2 · Fitness profile <span className="normal-case">(filled in by the member)</span>
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {(
                  [
                    ['Goal', profile.goal],
                    [
                      'Experience',
                      profile.experienceLevel ? LEVELS[profile.experienceLevel] : null,
                    ],
                    [
                      'Available days',
                      profile.availableDays ? `${profile.availableDays} a week` : null,
                    ],
                    [
                      'Time per session',
                      profile.minutesPerSession ? `${profile.minutesPerSession} min` : null,
                    ],
                  ] as const
                ).map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-xs text-white/55">{term}</dt>
                    <dd className={value ? 'text-white' : 'text-amber-200'}>
                      {value ?? 'Not filled in'}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4">
                <p className="text-xs text-white/55">Injuries and health limitations</p>
                {profile.limitations.length > 0 ? (
                  <ul className="mt-1 grid gap-1">
                    {profile.limitations.map((item) => (
                      <li
                        key={item}
                        className="border-l-2 border-amber-300 pl-2 text-sm text-white"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-white/80">None recorded</p>
                )}
              </div>
              {context.missing.length > 0 && (
                <p
                  role="alert"
                  className="mt-4 border-l-4 border-amber-300 bg-black/50 px-3 py-2 text-sm"
                >
                  The profile is missing the {context.missing.map((m) => MISSING[m]).join(', ')}.
                  Ask {context.member.fullName} to complete their fitness profile before generating.
                </p>
              )}
            </section>

            <section className={panel} aria-labelledby={`${id}-equipment`}>
              <h3 id={`${id}-equipment`} className={label}>
                3 · Equipment at {context.member.branchName}
              </h3>
              <ul className="mt-3 grid gap-2 text-sm">
                {context.equipment.map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-3">
                    <span
                      className={
                        item.status === 'WORKING' ? 'text-white' : 'text-white/45 line-through'
                      }
                    >
                      {item.name}
                    </span>
                    <span className="shrink-0 text-xs text-white/55">
                      {item.status === 'WORKING'
                        ? CATEGORY[item.category]
                        : 'Out of order · not used'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className={`${panel} mb-4`} aria-labelledby={`${id}-constraints`}>
            <h3 id={`${id}-constraints`} className={label}>
              4 · Your constraints
            </h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor={`${id}-days`} className={label}>
                  Training days
                </label>
                <select
                  id={`${id}-days`}
                  value={constraints.trainingDays}
                  onChange={(event) => set('trainingDays', Number(event.target.value))}
                  className={`${field} w-full px-3`}
                >
                  {Array.from({ length: Math.min(days, 5) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n} className="bg-zinc-900">
                      {n} {n === 1 ? 'day' : 'days'} a week
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${id}-minutes`} className={label}>
                  Longest session (min)
                </label>
                <input
                  id={`${id}-minutes`}
                  inputMode="numeric"
                  value={constraints.maxMinutes ?? ''}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/[^0-9]/g, '');
                    set('maxMinutes', digits ? Number(digits) : null);
                  }}
                  placeholder={
                    profile.minutesPerSession
                      ? `${profile.minutesPerSession} (member’s time)`
                      : '60'
                  }
                  className={`${field} w-full px-3`}
                />
              </div>
              <fieldset>
                <legend className={label}>Intensity</legend>
                <div className="flex">
                  {(['LIGHT', 'MODERATE', 'HARD'] as const).map((level) => (
                    <label
                      key={level}
                      className={`has-focus-visible:outline-brand-400 flex h-10 flex-1 cursor-pointer items-center justify-center border text-sm has-focus-visible:outline-2 ${
                        constraints.intensity === level
                          ? 'border-brand-400 bg-brand-400 font-semibold text-black'
                          : 'border-white/20 bg-black/40 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <input
                        type="radio"
                        name="intensity"
                        value={level}
                        checked={constraints.intensity === level}
                        onChange={() => set('intensity', level)}
                        className="sr-only"
                      />
                      {level[0] + level.slice(1).toLowerCase()}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="sm:col-span-3 sm:grid sm:grid-cols-2 sm:gap-4">
                <div>
                  <label htmlFor={`${id}-focus`} className={label}>
                    Focus (optional)
                  </label>
                  <input
                    id={`${id}-focus`}
                    value={constraints.focus}
                    maxLength={200}
                    onChange={(event) => set('focus', event.target.value)}
                    placeholder="e.g. More upper body, keep it simple"
                    className={`${field} w-full px-3`}
                  />
                </div>
                <div className="mt-4 sm:mt-0">
                  <label htmlFor={`${id}-avoid`} className={label}>
                    Avoid (optional)
                  </label>
                  <input
                    id={`${id}-avoid`}
                    value={constraints.avoid}
                    maxLength={200}
                    onChange={(event) => set('avoid', event.target.value)}
                    placeholder="e.g. Box jumps, overhead pressing"
                    className={`${field} w-full px-3`}
                  />
                </div>
              </div>
            </div>
          </section>

          <section
            className="mb-4 border border-white/15 bg-black/60"
            aria-labelledby={`${id}-sent`}
          >
            <button
              type="button"
              id={`${id}-sent`}
              aria-expanded={showPayload}
              onClick={() => {
                setShowPayload((open) => !open);
                if (!showPayload) refreshPayload();
              }}
              className="focus-visible:outline-brand-400 flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm font-semibold focus-visible:outline-2"
            >
              What is sent, and what isn’t
              <span className="text-brand-400 text-xs">{showPayload ? 'Hide' : 'Show'}</span>
            </button>
            {showPayload && (
              <div className="grid gap-4 border-t border-white/10 px-5 py-4 lg:grid-cols-2">
                <div>
                  <p className={label}>From this page to the backend</p>
                  <pre className="overflow-x-auto bg-black/70 p-3 text-xs leading-relaxed text-white/85">
                    {JSON.stringify(request, null, 2)}
                  </pre>
                  <p className="mt-2 text-xs text-white/60">
                    The member’s internal id and your constraints only. The backend loads the
                    profile and equipment itself, filtered by your gym.
                  </p>
                </div>
                <div>
                  <p className={label}>From the backend to the AI{samples ? ' (sample)' : ''}</p>
                  {samples && loaded?.ok && loaded.samplePayload ? (
                    <pre className="max-h-72 overflow-auto bg-black/70 p-3 text-xs leading-relaxed text-white/85">
                      {JSON.stringify(loaded.samplePayload, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-sm text-white/70">
                      Built on the server; not shown in the browser.
                    </p>
                  )}
                  <ul className="mt-2 grid gap-1 text-xs text-white/60">
                    {[
                      'No name, phone, email or member code: an internal id instead',
                      'Only working equipment of the member’s branch',
                      'The AI key stays on the server; this page never calls the AI',
                    ].map((line) => (
                      <li key={line} className="flex gap-1.5">
                        <CheckIcon className="text-brand-400 mt-0.5 size-3.5 shrink-0" />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>

          {generating ? (
            <section
              className={`${panel} border-t-brand-400 border-t-2`}
              aria-live="polite"
              aria-busy="true"
            >
              <p className="font-semibold">Generating the draft…</p>
              <ol className="mt-3 grid gap-2 text-sm">
                {STEPS.map((text, index) => (
                  <li
                    key={text}
                    className={`flex items-center gap-2 ${index <= step ? 'text-white' : 'text-white/40'}`}
                  >
                    {index < step ? (
                      <CheckIcon className="text-brand-400 size-4" />
                    ) : index === step ? (
                      <span
                        aria-hidden
                        className="border-brand-400 size-4 rounded-full border-2 border-t-transparent motion-safe:animate-spin"
                      />
                    ) : (
                      <span aria-hidden className="size-4 rounded-full border border-white/25" />
                    )}
                    {text}
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
              {samples && (
                <label className="mr-auto flex items-center gap-2 text-xs text-white/55">
                  Development sample: backend answers
                  <select
                    value={simulate}
                    onChange={(event) => setSimulate(event.target.value as SimulatedOutcome)}
                    className={`${field} h-9 px-2 text-xs`}
                  >
                    <option value="success" className="bg-zinc-900">
                      Normally
                    </option>
                    <option value="AI_UNAVAILABLE" className="bg-zinc-900">
                      AI unavailable
                    </option>
                    <option value="QUOTA_EXCEEDED" className="bg-zinc-900">
                      Monthly AI limit reached
                    </option>
                    <option value="INVALID_OUTPUT" className="bg-zinc-900">
                      Invalid AI output
                    </option>
                  </select>
                </label>
              )}
              <Link href={`/${locale}/trainer/training-plans/new`} className={quietButton}>
                Create it myself
              </Link>
              <button type="button" disabled={!ready} onClick={generate} className={primaryButton}>
                <SparklesIcon className="size-4" />
                Generate draft
              </button>
            </div>
          )}

          {failure && (
            <div
              role="alert"
              className="mt-4 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
            >
              <p className="font-semibold">No draft was created</p>
              <p className="mt-1 text-white/85">{failure.message}</p>
              {failure.code !== 'QUOTA_EXCEEDED' && (
                <button type="button" onClick={generate} className={`${quietButton} mt-3`}>
                  Try again
                </button>
              )}
            </div>
          )}
          <p className="mt-4 text-xs text-white/50">
            Drafts are labelled AI-generated and wait in AI Draft Review. They don’t give medical
            advice; check them against the member’s limitations before approving.
          </p>
        </>
      )}
    </div>
  );
}
