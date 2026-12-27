'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { ChevronLeftIcon } from '@/shared/ui/icons';
import {
  loadRecommendationScenarioAction,
  loadWorkoutSnapshotAction,
  submitRecommendationDraftAction,
} from '../actions';
import type {
  MockMemberFitnessSnapshot,
  RecommendationScenarioKey,
  RecommendationScenarioOption,
  WorkoutRecommendationResult,
} from '../types/member-assistant.types';
import { AdaptiveRecommendationsPanel } from './adaptive-recommendations-panel';

export function MemberAdaptiveTrainingWorkspace({
  locale,
  defaultScenarioKey,
  scenarios,
  initialRecommendation,
}: {
  locale: Locale;
  defaultScenarioKey: RecommendationScenarioKey;
  scenarios: RecommendationScenarioOption[];
  initialRecommendation: WorkoutRecommendationResult;
}) {
  const [selectedScenario, setSelectedScenario] =
    useState<RecommendationScenarioKey>(defaultScenarioKey);
  const [snapshot, setSnapshot] = useState<MockMemberFitnessSnapshot | null>(
    initialRecommendation.snapshot
  );
  const [recommendationResult, setRecommendationResult] =
    useState<WorkoutRecommendationResult | null>(null);
  const [generatingAdvice, startAdviceTransition] = useTransition();
  const [loadingSnapshot, startSnapshotTransition] = useTransition();
  const [submittingDraft, startDraftTransition] = useTransition();

  const handleGenerateAdvice = () => {
    startAdviceTransition(async () => {
      try {
        const res = await loadRecommendationScenarioAction({
          locale,
          scenarioKey: selectedScenario,
        });
        if (res.snapshot) setSnapshot(res.snapshot);
        setRecommendationResult(res);
      } catch {
        setRecommendationResult({
          ok: false,
          code: 'AI_UNAVAILABLE',
          snapshot,
          message: 'Unable to analyze your training records right now.',
        });
      }
    });
  };

  const handleSelectScenario = (scenarioKey: RecommendationScenarioKey) => {
    setSelectedScenario(scenarioKey);
    setRecommendationResult(null);
    startSnapshotTransition(async () => {
      try {
        const nextSnapshot = await loadWorkoutSnapshotAction({
          locale,
          scenarioKey,
        });
        setSnapshot(nextSnapshot);
      } catch {
        setSnapshot(null);
      }
    });
  };

  const handleSubmitDraft = () => {
    startDraftTransition(async () => {
      try {
        const res = await submitRecommendationDraftAction({
          locale,
          scenarioKey: selectedScenario,
        });
        if (res.snapshot) setSnapshot(res.snapshot);
        setRecommendationResult(res);
      } catch {
        setRecommendationResult({
          ok: false,
          code: 'AI_UNAVAILABLE',
          snapshot,
          message: 'Unable to submit trainer approval draft right now.',
        });
      }
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <Link
          href={`/${locale}/member/assistant`}
          className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline focus-visible:outline-2"
        >
          <ChevronLeftIcon className="size-4" />
          <span>Back to Member Assistant</span>
        </Link>
      </div>

      <AdaptiveRecommendationsPanel
        locale={locale}
        scenarios={scenarios}
        selectedScenario={selectedScenario}
        snapshot={snapshot}
        result={recommendationResult}
        generatingAdvice={generatingAdvice}
        loadingSnapshot={loadingSnapshot}
        submittingDraft={submittingDraft}
        onGenerateAdvice={handleGenerateAdvice}
        onSelectScenario={handleSelectScenario}
        onSubmitDraft={handleSubmitDraft}
      />
    </div>
  );
}
