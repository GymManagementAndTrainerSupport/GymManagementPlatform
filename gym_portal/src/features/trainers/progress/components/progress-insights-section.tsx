'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon, RefreshCwIcon, SparklesIcon } from '@/shared/ui/icons';
import { quietButton } from '../../members/components/styles';
import { generateProgressInsightsAction } from '../actions';
import type {
  AiProgressInsightsResponse,
  InsightPriority,
} from '../types/ai-progress-insights.types';
import type { ProgressTimeRange } from '../types/member-progress.types';

const primaryButton =
  'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';

const PRIORITY_STYLES: Record<InsightPriority, { label: string; dot: string; badge: string }> = {
  POSITIVE: {
    label: 'Positive',
    dot: 'bg-brand-400',
    badge: 'text-brand-300 border-brand-400/35 bg-brand-400/10',
  },
  ATTENTION: {
    label: 'Attention',
    dot: 'bg-amber-300',
    badge: 'text-amber-200 border-amber-300/35 bg-amber-400/10',
  },
  FOLLOW_UP: {
    label: 'Follow-up',
    dot: 'bg-sky-300',
    badge: 'text-sky-200 border-sky-300/35 bg-sky-400/10',
  },
};

/**
 * Compact AI Progress Insights section (FR-AI-09 demo).
 * Shows at most 3-4 prioritized, actionable insights derived from mock records without repeating
 * raw numbers or charts already shown above.
 */
export function ProgressInsightsSection({
  locale,
  memberId,
  memberName,
  range,
}: {
  locale: Locale;
  memberId: string;
  memberName: string;
  range: ProgressTimeRange;
}) {
  const [pending, startTransition] = useTransition();
  const [response, setResponse] = useState<AiProgressInsightsResponse | null>(null);

  const runAnalysis = () => {
    startTransition(async () => {
      const result = await generateProgressInsightsAction({ locale, memberId, range });
      setResponse(result);
    });
  };

  return (
    <section
      aria-labelledby="progress-insights-heading"
      className="border-l-brand-400 border border-l-2 border-white/15 bg-black/60 p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-brand-400 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] uppercase">
              <SparklesIcon className="size-3.5" />
              AI Progress Insights
            </span>
            <span className="border border-amber-300/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold tracking-[0.1em] text-amber-200 uppercase">
              AI-Generated Demo
            </span>
          </div>
          <h3 id="progress-insights-heading" className="mt-1 text-base font-semibold text-white">
            Actionable Coaching Highlights
          </h3>
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={runAnalysis}
          className={response ? quietButton : primaryButton}
        >
          {response ? <RefreshCwIcon className="size-3.5" /> : <SparklesIcon className="size-4" />}
          {pending ? 'Analyzing…' : response ? 'Regenerate' : 'Generate Progress Insights'}
        </button>
      </div>

      {pending && (
        <div
          aria-live="polite"
          aria-busy="true"
          className="mt-4 flex items-center gap-3 border border-white/10 bg-zinc-900/75 px-4 py-3 text-sm text-white/85"
        >
          <span
            aria-hidden="true"
            className="border-brand-400 size-4 shrink-0 rounded-full border-2 border-t-transparent motion-safe:animate-spin"
          />
          Reviewing {memberName}’s attendance, workout logs, and measurements…
        </div>
      )}

      {!pending && !response && (
        <p className="mt-3 text-xs text-white/65">
          Generate concise coaching recommendations and plateau checks from {memberName}’s
          recorded history.
        </p>
      )}

      {!pending && response && !response.ok && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0 text-rose-200" />
            <span>{response.message}</span>
          </div>
          <button type="button" onClick={runAnalysis} className={quietButton}>
            <RefreshCwIcon className="size-3.5" />
            Retry
          </button>
        </div>
      )}

      {!pending && response?.ok && response.status === 'insufficient_data' && (
        <div
          role="status"
          className="mt-4 border-l-2 border-amber-300 bg-zinc-900/75 px-4 py-3 text-sm"
        >
          <p className="font-semibold text-amber-200">Insufficient historical data</p>
          <p className="mt-0.5 text-xs text-white/75">{response.reason}</p>
        </div>
      )}

      {!pending && response?.ok && response.status === 'no_meaningful_insights' && (
        <div
          role="status"
          className="mt-4 border border-white/15 bg-zinc-900/75 px-4 py-3 text-xs text-white/75"
        >
          {response.reason}
        </div>
      )}

      {!pending && response?.ok && response.status === 'ready' && (
        <ul className="mt-4 divide-y divide-white/10 border border-white/15 bg-zinc-900/75">
          {response.report.insights.map((insight) => {
            const style = PRIORITY_STYLES[insight.priority];
            return (
              <li key={insight.id} className="px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                    >
                      <span aria-hidden="true" className={`size-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                    {insight.isPlateau && (
                      <span className="border border-white/20 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-white/70 uppercase">
                        Possible Plateau
                      </span>
                    )}
                    <h4 className="text-sm font-semibold text-white">{insight.title}</h4>
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                  {insight.interpretation}
                </p>
                {insight.actionOrQuestion && (
                  <p className="mt-1 text-xs text-white/60">
                    <span className="font-semibold text-white/75">Next step:</span>{' '}
                    {insight.actionOrQuestion}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
