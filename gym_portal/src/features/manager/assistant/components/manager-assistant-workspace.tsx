'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { portalFieldSurface, portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { ArrowRightIcon, ChevronRightIcon, RefreshCwIcon, SparklesIcon } from '@/shared/ui/icons';
import {
  answerAssistantQuestion,
  buildAnalysisSummary,
  buildSimulationScenario,
  deriveBusinessInsights,
} from '../lib/assistant-engine';
import type {
  AssistantChatMessage,
  AssistantFocusArea,
  AssistantInsightPriority,
  BusinessInsight,
  ManagerAssistantData,
} from '../types/manager-assistant.types';
import { AskAssistantDrawer } from './ask-assistant-panel';
import { SimulationModal } from './simulation-modal';

const FOCUS_OPTIONS: readonly { value: AssistantFocusArea; label: string }[] = [
  { value: 'all', label: 'All Areas' },
  { value: 'revenue', label: 'Revenue' },
  { value: 'renewals', label: 'Renewals' },
  { value: 'attendance', label: 'Attendance' },
  { value: 'trainers', label: 'Trainers' },
];

const ANALYSIS_STEPS = [
  'Scanning 30-day gym metrics…',
  'Comparing branch performance…',
  'Preparing clear recommendations…',
];

const PRIORITY_DOTS: Record<AssistantInsightPriority, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-400',
  info: 'bg-brand-400',
};

const PRIORITY_LABELS: Record<AssistantInsightPriority, string> = {
  high: 'Needs attention',
  medium: 'Worth reviewing',
  info: 'Opportunity',
};

type AssistantViewPhase = 'idle' | 'analyzing' | 'results';

export function ManagerAssistantWorkspace({ data }: { data: ManagerAssistantData }) {
  const [phase, setPhase] = useState<AssistantViewPhase>('idle');
  const [analysisStep, setAnalysisStep] = useState(0);
  const [branchId, setBranchId] = useState<string>('all');
  const [focusArea, setFocusArea] = useState<AssistantFocusArea>('all');
  const [activeInsightId, setActiveInsightId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const timerRefs = useRef<number[]>([]);

  useEffect(() => {
    const timers = timerRefs.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  };

  const runAnalysis = () => {
    clearTimers();
    setPhase('analyzing');
    setAnalysisStep(0);
    setActiveInsightId(null);
    setMessages([]);

    const step1 = window.setTimeout(() => setAnalysisStep(1), 450);
    const step2 = window.setTimeout(() => setAnalysisStep(2), 900);
    const done = window.setTimeout(() => setPhase('results'), 1350);
    timerRefs.current = [step1, step2, done];
  };

  const handleReset = () => {
    clearTimers();
    setPhase('idle');
    setActiveInsightId(null);
    setMessages([]);
  };

  const branchLabel =
    branchId === 'all'
      ? 'All Branches'
      : (data.branches.find((b) => b.id === branchId)?.name ?? 'Selected Branch');

  const focusLabel = FOCUS_OPTIONS.find((item) => item.value === focusArea)?.label ?? 'All Areas';

  const insights = useMemo(
    () => deriveBusinessInsights(data.dataset, branchId, focusArea),
    [data.dataset, branchId, focusArea]
  );

  const summaryText = useMemo(
    () => buildAnalysisSummary(insights, branchLabel, focusLabel),
    [insights, branchLabel, focusLabel]
  );

  const activeInsight: BusinessInsight | null = useMemo(
    () => (activeInsightId ? (insights.find((item) => item.id === activeInsightId) ?? null) : null),
    [activeInsightId, insights]
  );

  const activeScenario = useMemo(
    () => (activeInsight ? buildSimulationScenario(data.dataset, activeInsight) : null),
    [data.dataset, activeInsight]
  );

  const handleAsk = (question: string) => {
    const nowIso = new Date().toISOString();
    const { answer, basis } = answerAssistantQuestion(data.dataset, branchId, question);
    setMessages((prev) => [
      ...prev,
      {
        id: `mgr-${Date.now()}-${prev.length}`,
        role: 'manager',
        content: question,
        timestamp: nowIso,
      },
      {
        id: `ai-${Date.now()}-${prev.length + 1}`,
        role: 'assistant',
        content: answer,
        basis,
        timestamp: nowIso,
      },
    ]);
  };

  const floatingChat = (
    <>
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        aria-label="Open Ask Assistant"
        className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 fixed right-5 bottom-5 z-30 inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-semibold text-black shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
      >
        <SparklesIcon className="size-4" />
        <span>Ask Assistant</span>
      </button>

      {chatOpen && (
        <AskAssistantDrawer
          branchLabel={branchLabel}
          messages={messages}
          onAsk={handleAsk}
          onReset={() => setMessages([])}
          onClose={() => setChatOpen(false)}
        />
      )}
    </>
  );

  // Phase 1: Clean, centered empty state with scope constraints and rounded Analyze button
  if (phase === 'idle') {
    return (
      <>
        <div className="flex min-h-[calc(100dvh-11rem)] flex-col items-center justify-center px-4 py-10 text-center">
          <div className="mx-auto flex max-w-lg flex-col items-center space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Business Assistant
              </h2>
              <p className="text-sm leading-relaxed text-white/65">
                Choose a branch and focus area, then run an analysis for clear, actionable
                recommendations backed by your gym’s data.
              </p>
            </div>

            {/* Scope constraints before analyzing */}
            <div className="flex w-full flex-col items-center gap-3">
              <div className="relative w-full max-w-xs">
                <label htmlFor="assistant-scope-branch" className="sr-only">
                  Select branch
                </label>
                <select
                  id="assistant-scope-branch"
                  value={branchId}
                  onChange={(event) => setBranchId(event.target.value)}
                  className={`${portalFieldSurface} h-10 w-full cursor-pointer appearance-none rounded-full px-10 text-center text-sm`}
                >
                  <option value="all" className="bg-zinc-900">
                    All Branches
                  </option>
                  {data.branches.map((branch) => (
                    <option key={branch.id} value={branch.id} className="bg-zinc-900">
                      {branch.name}
                    </option>
                  ))}
                </select>
                <ChevronRightIcon
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 rotate-90 text-white/75"
                />
              </div>

              <div
                role="group"
                aria-label="Insight focus area"
                className="flex flex-wrap justify-center gap-2"
              >
                {FOCUS_OPTIONS.map((option) => {
                  const selected = focusArea === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setFocusArea(option.value)}
                      className={`focus-visible:outline-brand-400 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 ${
                        selected
                          ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                          : 'border-white/20 bg-black/30 text-white/70 hover:border-white/40 hover:text-white'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prominent rounded central action button */}
            <button
              type="button"
              onClick={runAnalysis}
              className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-12 items-center justify-center gap-2.5 rounded-full px-8 text-sm font-semibold text-black shadow-[0_0_32px_rgba(62,207,142,0.28)] transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 active:scale-[0.98]"
            >
              <SparklesIcon className="size-4" />
              <span>Analyze My Gym</span>
            </button>

            <p className="text-[11px] text-white/45">
              Simulated AI insights · No gym records are modified
            </p>
          </div>
        </div>
        {floatingChat}
      </>
    );
  }

  // Phase 2: Simulated AI analyzing animation
  if (phase === 'analyzing') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[calc(100dvh-11rem)] flex-col items-center justify-center px-4 py-10 text-center"
      >
        <div className="border-brand-400/40 bg-brand-400/10 grid size-16 animate-pulse place-items-center rounded-full border">
          <SparklesIcon className="text-brand-300 size-7" />
        </div>
        <h2 className="mt-5 text-lg font-semibold text-white">Analyzing {branchLabel}…</h2>
        <p className="mt-1.5 text-sm text-white/65">{ANALYSIS_STEPS[analysisStep]}</p>
        <p className="mt-3 text-xs text-white/45">Focus: {focusLabel}</p>
      </div>
    );
  }

  // Phase 3: Clean structured executive briefing (no grid of cards)
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-1 pb-20 sm:py-2 sm:pb-20">
      {/* Compact context & re-run bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-white/90">
            <span aria-hidden="true" className="bg-brand-400 size-1.5 rounded-full" />
            {branchLabel}
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-white/75">
            {focusLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="focus-visible:outline-brand-400 inline-flex h-9 items-center rounded-full border border-white/20 bg-black/30 px-3.5 text-xs font-semibold text-white/85 hover:border-white/40 hover:text-white focus-visible:outline-2"
          >
            Change Scope
          </button>
          <button
            type="button"
            onClick={runAnalysis}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-black focus-visible:outline-2"
          >
            <RefreshCwIcon className="size-3.5" />
            Analyze Again
          </button>
        </div>
      </div>

      {/* Structured AI briefing surface */}
      <article className={`${portalGlassPanel} divide-y divide-white/10 rounded-lg bg-zinc-950/70`}>
        {/* Executive summary */}
        <section className="space-y-2 p-5 sm:p-6">
          <p className="text-brand-300 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase">
            <SparklesIcon className="size-3.5" />
            Executive Summary
          </p>
          <p className="text-sm leading-relaxed text-white sm:text-[15px]">{summaryText}</p>
        </section>

        {/* Numbered findings & recommendations */}
        <section className="p-5 sm:p-6">
          <h3 className="text-[11px] font-semibold tracking-[0.1em] text-white/55 uppercase">
            Key Findings &amp; Recommendations
          </h3>

          {insights.length === 0 ? (
            <p className="py-6 text-sm text-white/60">
              No insights matched <strong>{branchLabel}</strong> and <strong>{focusLabel}</strong>.
              Try changing the scope to review another area.
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-white/10">
              {insights.map((insight, index) => (
                <li key={insight.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-white/40">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h4 className="text-sm font-semibold text-white">{insight.title}</h4>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-white/75">
                        <span
                          aria-hidden="true"
                          className={`size-1.5 rounded-full ${PRIORITY_DOTS[insight.priority]}`}
                        />
                        {PRIORITY_LABELS[insight.priority]}
                      </span>
                      <span className="font-mono text-[11px] text-white/55 tabular-nums">
                        {insight.dataPoint}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pl-6 text-xs leading-relaxed">
                    <p className="text-white/85">{insight.observation}</p>
                    <p className="text-white/60">
                      <span className="font-medium text-white/80">Impact:</span>{' '}
                      {insight.whyItMatters}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <p className="text-brand-200">
                        <span className="text-brand-300 font-semibold">Recommendation:</span>{' '}
                        {insight.recommendedAction}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveInsightId(insight.id)}
                        className="text-brand-300 hover:text-brand-200 focus-visible:outline-brand-400 inline-flex shrink-0 items-center gap-1 text-xs font-semibold underline-offset-4 hover:underline focus-visible:outline-2"
                      >
                        <span>Estimate impact</span>
                        <ArrowRightIcon className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Concise disclaimer */}
        <footer className="px-5 py-3 text-[11px] text-white/45 sm:px-6">
          Generated from current 30-day mock gym metrics for {branchLabel}. Projections are
          estimates only and never alter gym records.
        </footer>
      </article>

      {activeScenario && (
        <SimulationModal scenario={activeScenario} onClose={() => setActiveInsightId(null)} />
      )}

      {floatingChat}
    </div>
  );
}
