'use server';

import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { sendMemberAssistantQuestion } from './services/member-chatbot.service';
import {
  getMemberWorkoutRecommendation,
  getMemberWorkoutSnapshot,
  submitPlanChangeDraftForTrainerApproval,
} from './services/workout-recommendations.service';
import type {
  AssistantLanguagePreference,
  ChatbotReplyResult,
  MockMemberFitnessSnapshot,
  RecommendationScenarioKey,
  WorkoutRecommendationResult,
} from './types/member-assistant.types';

export async function askMemberAssistantAction({
  locale,
  question,
  languagePreference = 'AUTO',
  simulateUnavailable = false,
}: {
  locale: Locale;
  question: string;
  languagePreference?: AssistantLanguagePreference;
  simulateUnavailable?: boolean;
}): Promise<ChatbotReplyResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  return sendMemberAssistantQuestion({
    memberId: session.user.id,
    gymId,
    gymName,
    question,
    languagePreference,
    simulateUnavailable,
  });
}

export async function loadWorkoutSnapshotAction({
  locale,
  scenarioKey,
}: {
  locale: Locale;
  scenarioKey: RecommendationScenarioKey;
}): Promise<MockMemberFitnessSnapshot | null> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  return getMemberWorkoutSnapshot({
    memberId: session.user.id,
    gymId,
    gymName,
    scenarioKey,
  });
}

export async function loadRecommendationScenarioAction({
  locale,
  scenarioKey,
}: {
  locale: Locale;
  scenarioKey: RecommendationScenarioKey;
}): Promise<WorkoutRecommendationResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  return getMemberWorkoutRecommendation({
    memberId: session.user.id,
    gymId,
    gymName,
    scenarioKey,
  });
}

export async function submitRecommendationDraftAction({
  locale,
  scenarioKey,
}: {
  locale: Locale;
  scenarioKey: RecommendationScenarioKey;
}): Promise<WorkoutRecommendationResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  return submitPlanChangeDraftForTrainerApproval({
    memberId: session.user.id,
    memberName: session.user.fullName,
    gymId,
    gymName,
    scenarioKey,
  });
}
