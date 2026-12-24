'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon, CheckIcon, RefreshCwIcon, SparklesIcon } from '@/shared/ui/icons';
import { field, pageTitle, quietButton } from '../../members/components/styles';
import { generateDietDraftAction, loadDietGeneratorContextAction } from '../actions';
import {
  AI_DIET_PREF_LIMITS,
  validateDietGenerationPreferences,
} from '../services/ai-diet-generator.service';
import type {
  AiDietGeneratorInitialData,
  AiDietMemberContext,
  DietGenerationPreferences,
  DietPreferenceErrors,
  GenerateDietDraftResult,
  GeneratedDietDraft,
  SimulatedDietOutcome,
} from '../types/ai-diet-generator.types';
import { DietDraftReviewPanel } from './diet-draft-review-panel';
import { primaryButton } from './diet-plan-status';

const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';
const panel = 'border border-white/15 bg-zinc-900/75 p-5';
const digitsOnly = (value: string) => value.replace(/[^0-9]/g, '');

const LEVELS = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
} as const;

const MISSING = {
  goal: 'goal',
  experienceLevel: 'fitness level',
} as const;

/** Progress steps shown while a diet draft is being prepared (matches workout generator flow). */
const STEPS = [
  'Request sent to the backend',
  'Backend loads the fitness profile and dietary notes',
  'AI drafts the nutrition plan',
  'Backend validates meals and nutrition targets',
];

const defaultPreferences = (context: AiDietMemberContext | null): DietGenerationPreferences => ({
  goal: context?.profile.goal ?? '',
  dietaryPreferences: '',
  mealsPerDay: 3,
  durationWeeks: 6,
  additionalInstructions: '',
});

/**
 * AI Diet Plan Generator (/trainer/diet-plans/generate), aligned with the AI Workout Plan
 * Generator flow: select an assigned member, inspect their fitness profile and dietary notes,
 * adjust preferences, preview what goes to the AI, and generate an editable draft for review
 * before saving or assigning.
 */
export function AiDietGenerator({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: AiDietGeneratorInitialData;
}) {
  const id = useId();
  const { members, samples } = initialData;

  const [memberId, setMemberId] = useState(initialData.initialMemberId ?? '');
  const [loaded, setLoaded] = useState(initialData.initialContext);
  const [loadingContext, startLoadingContext] = useTransition();
  const [generating, startGenerating] = useTransition();
  const [step, setStep] = useState(0);
  const [simulate, setSimulate] = useState<SimulatedDietOutcome>('success');
  const [showPayload, setShowPayload] = useState(false);

  const initialCtx = initialData.initialContext?.ok ? initialData.initialContext.context : null;
  const [preferences, setPreferences] = useState<DietGenerationPreferences>(() =>
    defaultPreferences(initialCtx)
  );
  const [prefErrors, setPrefErrors] = useState<DietPreferenceErrors | null>(null);
  const [failure, setFailure] = useState<Extract<GenerateDietDraftResult, { ok: false }> | null>(
    null
  );
  const [draft, setDraft] = useState<GeneratedDietDraft | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    []
  );

  const context = loaded?.ok ? loaded.context : null;
  const dietPlansBase = `/${locale}/trainer/diet-plans`;

  const setPref = <K extends keyof DietGenerationPreferences>(
    key: K,
    value: DietGenerationPreferences[K]
  ) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setPrefErrors((current) => (current ? { ...current, [key]: undefined } : null));
  };

  const selectMember = (nextMemberId: string) => {
    setMemberId(nextMemberId);
    setLoaded(null);
    setDraft(null);
    setFailure(null);
    setPrefErrors(null);
    if (!nextMemberId) {
      setPreferences(defaultPreferences(null));
      return;
    }
    startLoadingContext(async () => {
      const result = await loadDietGeneratorContextAction({ locale, memberId: nextMemberId });
      setLoaded(result);
      if (result.ok) {
        setPreferences((current) => ({
          ...current,
          goal: result.context.profile.goal ?? current.goal,
        }));
      }
    });
  };

  const refreshPayload = () =>
    startLoadingContext(async () => {
      if (memberId) {
        setLoaded(await loadDietGeneratorContextAction({ locale, memberId, preferences }));
      }
    });

  const retryMemberLoad = () => {
    if (memberId) selectMember(memberId);
  };

  const handleGenerate = () => {
    const errors = validateDietGenerationPreferences(memberId, preferences);
    if (Object.keys(errors).length > 0) {
      setPrefErrors(errors);
      return;
    }
    setPrefErrors(null);
    setFailure(null);
    setDraft(null);
    setStep(0);
    timer.current = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900);

    startGenerating(async () => {
      const result = await generateDietDraftAction({ locale, memberId, preferences, simulate });
      if (timer.current) clearInterval(timer.current);
      if (result.ok) {
        setStep(STEPS.length);
        setDraft(result.draft);
        return;
      }
      setFailure(result);
    });
  };

  const quotaExhausted = !!context?.usage && context.usage.used >= context.usage.limit;
  const ready =
    !!context &&
    context.missingProfileFields.length === 0 &&
    !quotaExhausted &&
    !loadingContext &&
    !generating;

  const requestPreview = { memberId, preferences };

  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={dietPlansBase}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← Diet Plans
      </Link>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={pageTitle}>Generate Diet Plan with AI</h2>
          <p className="mt-1 max-w-2xl text-sm text-white/80">
            The AI drafts a personalized nutrition plan from the member’s fitness profile, dietary
            notes, and your preferences. You review and edit the draft before anything reaches the
            member.
          </p>
        </div>
        {context?.usage && (
          <p className="text-xs text-white/60">
            AI requests this month:{' '}
            <span className="font-semibold text-white">
              {context.usage.used} of {context.usage.limit}
            </span>
          </p>
        )}
      </div>

      {/* 1. Member Selection & Fitness Profile */}
      <section className={`${panel} mb-4`} aria-labelledby={`${id}-member-section`}>
        <h3 id={`${id}-member-section`} className={label}>
          1 · Select Assigned Member
        </h3>

        {members.length === 0 ? (
          <div className="mt-2 border border-white/10 bg-black/40 p-4 text-sm text-white/75">
            <p className="font-semibold text-white">No assigned members found</p>
            <p className="mt-1 text-xs text-white/65">
              Diet plan drafts can only be generated for members assigned to you.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,22rem)_1fr] sm:items-center">
            <div>
              <label htmlFor={`${id}-member`} className="sr-only">
                Assigned member
              </label>
              <select
                id={`${id}-member`}
                value={memberId}
                disabled={generating}
                onChange={(event) => selectMember(event.target.value)}
                aria-invalid={prefErrors?.memberId ? true : undefined}
                className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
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
            </div>
            {prefErrors?.memberId && (
              <p className="text-sm text-rose-200">{prefErrors.memberId}</p>
            )}
          </div>
        )}

        {loadingContext && !context && (
          <p className="mt-3 text-sm text-white/60">Loading the member’s fitness profile…</p>
        )}

        {loaded && !loaded.ok && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
          >
            <div className="flex items-center gap-2">
              <AlertCircleIcon className="size-4 shrink-0 text-rose-200" />
              <span>{loaded.message}</span>
            </div>
            <button type="button" onClick={retryMemberLoad} className={quietButton}>
              <RefreshCwIcon className="size-3.5" />
              Retry
            </button>
          </div>
        )}
      </section>

      {context && (
        <>
          {/* Member Fitness Profile + Dietary & Health Notes */}
          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <section className={panel} aria-labelledby={`${id}-profile-section`}>
              <h3 id={`${id}-profile-section`} className={label}>
                2 · Fitness Profile <span className="normal-case">(from member profile)</span>
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-white/55">Member</dt>
                  <dd className="text-white">{context.member.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-white/55">Branch</dt>
                  <dd className="text-white">{context.member.branchName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-white/55">Goal</dt>
                  <dd className={context.profile.goal ? 'text-white' : 'text-amber-200'}>
                    {context.profile.goal ?? 'Not filled in'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-white/55">Fitness level</dt>
                  <dd
                    className={
                      context.profile.experienceLevel ? 'text-white' : 'text-amber-200'
                    }
                  >
                    {context.profile.experienceLevel
                      ? LEVELS[context.profile.experienceLevel]
                      : 'Not filled in'}
                  </dd>
                </div>
              </dl>

              {context.missingProfileFields.length > 0 && (
                <p
                  role="alert"
                  className="mt-4 border-l-4 border-amber-300 bg-black/50 px-3 py-2 text-sm"
                >
                  The profile is missing the{' '}
                  {context.missingProfileFields.map((m) => MISSING[m]).join(' and ')}. Ask{' '}
                  {context.member.fullName} to complete their fitness profile before generating.
                </p>
              )}
            </section>

            <section className={panel} aria-labelledby={`${id}-dietary-section`}>
              <h3 id={`${id}-dietary-section`} className={label}>
                3 · Food Preferences &amp; Health Notes
              </h3>
              <div className="mt-3 space-y-3 text-sm">
                <div>
                  <p className="text-xs text-white/55">Food preferences &amp; dietary notes</p>
                  {context.dietaryPreferences.length > 0 ? (
                    <ul className="mt-1 grid gap-1">
                      {context.dietaryPreferences.map((pref) => (
                        <li key={pref} className="text-white">
                          • {pref}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-white/75">None recorded</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-white/55">Health limitations &amp; notes</p>
                  {context.profile.limitations.length > 0 ? (
                    <ul className="mt-1 grid gap-1">
                      {context.profile.limitations.map((item) => (
                        <li
                          key={item}
                          className="border-l-2 border-amber-300 pl-2 text-sm text-white"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-white/75">None recorded</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* 4. Generation Preferences */}
          <section className={`${panel} mb-4`} aria-labelledby={`${id}-prefs-section`}>
            <h3 id={`${id}-prefs-section`} className={label}>
              4 · Generation Preferences
            </h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-goal`} className={label}>
                  Fitness or nutrition goal
                </label>
                <input
                  id={`${id}-goal`}
                  value={preferences.goal}
                  maxLength={AI_DIET_PREF_LIMITS.goal}
                  disabled={generating}
                  onChange={(event) => setPref('goal', event.target.value)}
                  placeholder="e.g. Gain lean muscle mass"
                  aria-invalid={prefErrors?.goal ? true : undefined}
                  className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
                />
                {prefErrors?.goal && (
                  <p className="mt-1 text-xs text-rose-200">{prefErrors.goal}</p>
                )}
              </div>

              <div>
                <label htmlFor={`${id}-meals`} className={label}>
                  Meal frequency (per day)
                </label>
                <select
                  id={`${id}-meals`}
                  value={preferences.mealsPerDay}
                  disabled={generating}
                  onChange={(event) => setPref('mealsPerDay', Number(event.target.value))}
                  aria-invalid={prefErrors?.mealsPerDay ? true : undefined}
                  className={`${field} w-full px-3`}
                >
                  {[2, 3, 4, 5, 6].map((count) => (
                    <option key={count} value={count} className="bg-zinc-900">
                      {count} meals / snacks per day
                    </option>
                  ))}
                </select>
                {prefErrors?.mealsPerDay && (
                  <p className="mt-1 text-xs text-rose-200">{prefErrors.mealsPerDay}</p>
                )}
              </div>

              <div>
                <label htmlFor={`${id}-duration`} className={label}>
                  Plan duration (weeks, optional)
                </label>
                <input
                  id={`${id}-duration`}
                  inputMode="numeric"
                  value={preferences.durationWeeks ?? ''}
                  disabled={generating}
                  onChange={(event) => {
                    const digits = digitsOnly(event.target.value);
                    setPref('durationWeeks', digits ? Number(digits) : null);
                  }}
                  placeholder="e.g. 6"
                  aria-invalid={prefErrors?.durationWeeks ? true : undefined}
                  className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
                />
                {prefErrors?.durationWeeks && (
                  <p className="mt-1 text-xs text-rose-200">{prefErrors.durationWeeks}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`${id}-dietary`} className={label}>
                  Food preferences &amp; dietary restrictions (optional)
                </label>
                <input
                  id={`${id}-dietary`}
                  value={preferences.dietaryPreferences}
                  maxLength={AI_DIET_PREF_LIMITS.dietaryPreferences}
                  disabled={generating}
                  onChange={(event) => setPref('dietaryPreferences', event.target.value)}
                  placeholder="e.g. Dairy-free, vegetarian, no shellfish"
                  aria-invalid={prefErrors?.dietaryPreferences ? true : undefined}
                  className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
                />
                {prefErrors?.dietaryPreferences && (
                  <p className="mt-1 text-xs text-rose-200">{prefErrors.dietaryPreferences}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`${id}-instructions`} className={label}>
                  Additional instructions (optional)
                </label>
                <input
                  id={`${id}-instructions`}
                  value={preferences.additionalInstructions}
                  maxLength={AI_DIET_PREF_LIMITS.additionalInstructions}
                  disabled={generating}
                  onChange={(event) => setPref('additionalInstructions', event.target.value)}
                  placeholder="e.g. Simple prep, high-protein breakfast"
                  aria-invalid={prefErrors?.additionalInstructions ? true : undefined}
                  className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
                />
                {prefErrors?.additionalInstructions && (
                  <p className="mt-1 text-xs text-rose-200">
                    {prefErrors.additionalInstructions}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Privacy & Backend Request Transparency */}
          <section className="mb-4 border border-white/15 bg-black/60" aria-labelledby={`${id}-sent`}>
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
                    {JSON.stringify(requestPreview, null, 2)}
                  </pre>
                  <p className="mt-2 text-xs text-white/60">
                    Only the member’s internal id and your nutrition preferences. The backend loads
                    the member’s profile itself, scoped to your gym.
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
                      'Dietary restrictions and health limitations are included safely',
                      'The AI provider key stays on the server',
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

          {/* Generate Progress or Action Bar */}
          {generating ? (
            <section
              className={`${panel} border-t-brand-400 mb-4 border-t-2`}
              aria-live="polite"
              aria-busy="true"
            >
              <p className="font-semibold">Generating the diet plan draft…</p>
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
                        aria-hidden="true"
                        className="border-brand-400 size-4 rounded-full border-2 border-t-transparent motion-safe:animate-spin"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="size-4 rounded-full border border-white/25"
                      />
                    )}
                    {text}
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <div className="mb-4 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
              {samples && (
                <label className="mr-auto flex items-center gap-2 text-xs text-white/55">
                  Development sample: backend answers
                  <select
                    value={simulate}
                    onChange={(event) => setSimulate(event.target.value as SimulatedDietOutcome)}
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
              <Link
                href={
                  memberId
                    ? `${dietPlansBase}/new?member=${encodeURIComponent(memberId)}`
                    : `${dietPlansBase}/new`
                }
                className={quietButton}
              >
                Create it myself
              </Link>
              <button
                type="button"
                disabled={!ready}
                onClick={handleGenerate}
                className={primaryButton}
              >
                <SparklesIcon className="size-4" />
                Generate Diet Plan
              </button>
            </div>
          )}

          {failure && (
            <div
              role="alert"
              className="mb-4 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
            >
              <p className="font-semibold">No draft was created</p>
              <p className="mt-1 text-white/85">{failure.message}</p>
              {failure.code !== 'QUOTA_EXCEEDED' && (
                <button type="button" onClick={handleGenerate} className={`${quietButton} mt-3`}>
                  Try again
                </button>
              )}
            </div>
          )}

          {draft && (
            <div className="mb-4">
              <DietDraftReviewPanel
                locale={locale}
                draft={draft}
                onDiscard={() => setDraft(null)}
              />
            </div>
          )}
        </>
      )}

      <p className="text-xs text-white/50">
        Generated drafts do not give medical advice and are never saved or assigned to members until
        reviewed and confirmed by you.
      </p>
    </div>
  );
}
