'use client';

import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@/shared/ui/icons';
import type {
  MockMemberFitnessSnapshot,
  RecommendationScenarioKey,
  RecommendationScenarioOption,
  WorkoutRecommendationResult,
} from '../types/member-assistant.types';

export function AdaptiveRecommendationsPanel({
  locale,
  scenarios,
  selectedScenario,
  snapshot,
  result,
  generatingAdvice,
  loadingSnapshot,
  submittingDraft,
  onGenerateAdvice,
  onSelectScenario,
  onSubmitDraft,
}: {
  locale: Locale;
  scenarios: RecommendationScenarioOption[];
  selectedScenario: RecommendationScenarioKey;
  snapshot: MockMemberFitnessSnapshot | null;
  result: WorkoutRecommendationResult | null;
  generatingAdvice: boolean;
  loadingSnapshot: boolean;
  submittingDraft: boolean;
  onGenerateAdvice: () => void;
  onSelectScenario: (scenarioKey: RecommendationScenarioKey) => void;
  onSubmitDraft: () => void;
}) {
  const activeSnapshot = result?.snapshot ?? snapshot;
  const recommendation = result?.ok ? result.recommendation : null;
  const hasGenerated = result !== null;

  return (
    <section aria-label="Workout Advice" className="space-y-5 text-white">
      {/* Compact Training Context Bullets */}
      {loadingSnapshot ? (
        <div className="space-y-1.5 py-1">
          <div className="h-3.5 w-52 animate-pulse rounded bg-white/10" />
          <div className="h-3.5 w-64 animate-pulse rounded bg-white/10" />
        </div>
      ) : activeSnapshot ? (
        <ul className="space-y-1 text-xs text-white/75">
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="bg-brand-400 mt-1.5 size-1.5 shrink-0 rounded-full"
            />
            <span>
              <span className="font-semibold text-white">
                {activeSnapshot.completedSessionsLast14Days}/
                {activeSnapshot.scheduledSessionsLast14Days} sessions
              </span>{' '}
              completed in the last 14 days
              {activeSnapshot.missedSessionsLast14Days > 0
                ? ` (${activeSnapshot.missedSessionsLast14Days} missed)`
                : ''}
            </span>
          </li>
          {activeSnapshot.recordedInjuries.map((injury) => (
            <li key={injury} className="flex items-start gap-2 text-amber-200">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-300"
              />
              <span>Injury note: {injury}</span>
            </li>
          ))}
          {activeSnapshot.trainerConstraints.map((constraint) => (
            <li key={constraint} className="flex items-start gap-2 text-white/70">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-white/45"
              />
              <span>Constraint: {constraint}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Centered Primary Action */}
      <div
        className={`flex justify-center ${
          hasGenerated || generatingAdvice || loadingSnapshot
            ? 'pt-1'
            : 'min-h-[calc(100dvh-23rem)] items-center py-8'
        }`}
      >
        <button
          type="button"
          disabled={generatingAdvice || loadingSnapshot}
          onClick={onGenerateAdvice}
          className={`${
            hasGenerated
              ? `${portalQuietButton} rounded-full px-4 text-xs`
              : `${portalPrimaryButton} h-11 rounded-full px-7 text-sm`
          }`}
        >
          {hasGenerated ? (
            <RefreshCwIcon className="size-3.5" />
          ) : (
            <SparklesIcon className="size-4" />
          )}
          <span>
            {generatingAdvice
              ? 'Analyzing workouts…'
              : hasGenerated
                ? 'Re-analyze Workouts'
                : 'Analyze My Workouts'}
          </span>
        </button>
      </div>

      {/* Main Content Area */}
      {generatingAdvice || loadingSnapshot ? (
        <div aria-busy="true" aria-label="Analyzing workout records" className="space-y-3">
          <div className="h-24 animate-pulse rounded border border-white/10 bg-white/10" />
          <div className="h-32 animate-pulse rounded border border-white/10 bg-white/10" />
        </div>
      ) : !result ? null : !result.ok ? (
        <div
          role="alert"
          className="rounded border border-rose-300/35 bg-rose-500/10 p-4 text-xs text-white"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
            <div>
              <p className="font-semibold">Workout Advice Offline</p>
              <p className="mt-1 text-white/75">{result.message}</p>
            </div>
          </div>
          <Link
            href={`/${locale}/member/training`}
            className="text-brand-400 hover:text-brand-300 mt-3 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
          >
            <span>Open My Training</span>
            <ChevronRightIcon className="size-3.5" />
          </Link>
        </div>
      ) : (
        recommendation &&
        activeSnapshot && (
          <div className="space-y-6 border-t border-white/10 pt-5">
            {/* Actionable Recommendation */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-white">{recommendation.title}</h3>
                {recommendation.flaggedToTrainer &&
                  recommendation.draftApprovalStatus !== 'PENDING_TRAINER_APPROVAL' && (
                    <span className="rounded border border-sky-300/35 bg-sky-400/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                      Flagged to Trainer
                    </span>
                  )}
              </div>
              <p className="max-w-3xl text-sm leading-relaxed text-white/80">
                {recommendation.rationale}
              </p>

              <ul className="space-y-1.5 pt-1 text-sm text-white/90">
                {recommendation.actionSteps.map((step) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="bg-brand-400 mt-2 size-1.5 shrink-0 rounded-full"
                    />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* FR-AI-16 Proposed Plan Change (Trainer Approval Required) */}
            {recommendation.requiresTrainerApproval && recommendation.proposedAdjustment && (
              <div className="space-y-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-brand-300 text-[11px] font-bold tracking-[0.08em] uppercase">
                      Proposed Plan Change (Draft Only)
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {recommendation.proposedAdjustment.targetPlanTitle}
                    </p>
                  </div>
                  {recommendation.draftApprovalStatus === 'PENDING_TRAINER_APPROVAL' && (
                    <span className="border-brand-400/35 bg-brand-400/15 text-brand-300 inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold">
                      <CheckIcon className="size-3" />
                      Pending Approval
                    </span>
                  )}
                </div>

                <ul className="divide-y divide-white/10">
                  {recommendation.proposedAdjustment.proposedChanges.map((change) => (
                    <li key={change.exercise} className="space-y-0.5 py-2.5 text-xs">
                      <p className="text-sm font-semibold text-white">{change.exercise}</p>
                      <p className="text-white/55 line-through">{change.currentPrescription}</p>
                      <p className="text-brand-300 font-medium">{change.proposedPrescription}</p>
                    </li>
                  ))}
                </ul>

                {recommendation.draftApprovalStatus === 'PENDING_TRAINER_APPROVAL' ? (
                  <div className="space-y-1.5 text-xs text-white/75">
                    <p>
                      Draft{' '}
                      <span className="font-mono text-white/90">{recommendation.draftId}</span>{' '}
                      queued for {activeSnapshot.trainerName}. Your active plan remains unchanged
                      until trainer approval.
                    </p>
                    <Link
                      href={`/${locale}/member/messages`}
                      className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 font-semibold hover:underline"
                    >
                      <span>Message {activeSnapshot.trainerName}</span>
                      <ChevronRightIcon className="size-3" />
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={submittingDraft}
                    onClick={onSubmitDraft}
                    className={`${portalPrimaryButton} h-9 rounded-full px-5 text-xs`}
                  >
                    {submittingDraft
                      ? 'Submitting draft…'
                      : `Send Draft for ${activeSnapshot.trainerName ?? 'Trainer'} Approval`}
                  </button>
                )}
              </div>
            )}

            {/* Non-medical & Trainer-authority notice */}
            <p className="flex items-start gap-1.5 border-t border-white/10 pt-4 text-[11px] leading-snug text-white/55">
              <ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0 text-white/45" />
              <span>{recommendation.safetyNotice}</span>
            </p>
          </div>
        )
      )}

      {/* Demonstration Scenario Selector positioned cleanly at the bottom */}
      <div className="border-t border-white/10 pt-4">
        <div className="sm:max-w-md">
          <label
            htmlFor="recommendation-scenario-select"
            className="block text-[11px] font-semibold tracking-[0.08em] text-white/50 uppercase"
          >
            Training Scenario (Sample Records)
          </label>
          <select
            id="recommendation-scenario-select"
            value={selectedScenario}
            disabled={generatingAdvice || loadingSnapshot || submittingDraft}
            onChange={(e) => onSelectScenario(e.target.value as RecommendationScenarioKey)}
            className={`${portalField} mt-1.5 w-full rounded px-2.5 text-xs`}
          >
            {scenarios.map((opt) => (
              <option key={opt.key} value={opt.key} className="bg-zinc-900 text-white">
                {opt.label} — {opt.shortHint}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
