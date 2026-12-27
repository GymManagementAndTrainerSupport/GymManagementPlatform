// Service layer for Adaptive Workout Recommendations (FR-AI-15) and Trainer Plan-Change
// Draft Proposals (FR-AI-16). Strictly read-only on active workout plans; never writes business records.
import { getMockExercisesForPlan } from '@/features/members/training/mocks/workout-exercises.mock';
import { createMockActiveWorkoutPlan } from '@/features/members/training/mocks/workout-plans.mock';
import { upsertMemberSubmittedAiDraft } from '@/features/trainers/training-plans/mocks/ai-drafts.mock';
import { ensureMemberPlanForDraftApproval } from '@/features/trainers/training-plans/mocks/training-plans.mock';
import type { AiDraft } from '@/features/trainers/training-plans/types/ai-drafts.types';
import type {
  WorkoutExercise,
  WorkoutPlan,
} from '@/features/trainers/training-plans/types/training-plans.types';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { computeAdaptiveWorkoutRecommendation } from '../lib/adaptive-recommendations';
import {
  getMockMemberFitnessSnapshot,
  getSubmittedDraftId,
  RECOMMENDATION_SCENARIO_OPTIONS,
  saveSubmittedDraftId,
} from '../mocks/member-fitness-context.mock';
import type {
  MemberAssistantPageData,
  RecommendationScenarioKey,
  WorkoutRecommendationResult,
} from '../types/member-assistant.types';
import { getMemberChatbotBootstrap } from './member-chatbot.service';

export class MemberRecommendationsUnavailableError extends Error {
  constructor(message = 'Adaptive workout recommendations are temporarily unavailable.') {
    super(message);
    this.name = 'MemberRecommendationsUnavailableError';
  }
}

export async function getMemberWorkoutSnapshot(options: {
  memberId: string;
  gymId: string;
  gymName: string;
  scenarioKey?: RecommendationScenarioKey;
}) {
  if (!isMockDataEnabled() || !options.memberId || !options.gymId) {
    return null;
  }

  return getMockMemberFitnessSnapshot({
    memberId: options.memberId,
    gymId: options.gymId,
    gymName: options.gymName,
    scenarioKey: options.scenarioKey ?? 'FATIGUE_AND_INJURY',
  });
}

export async function getMemberWorkoutRecommendation(options: {
  memberId: string;
  gymId: string;
  gymName: string;
  scenarioKey?: RecommendationScenarioKey;
}): Promise<WorkoutRecommendationResult> {
  if (!options.memberId || !options.gymId) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      snapshot: null,
      message: 'Member gym scope could not be verified.',
    };
  }

  const scenarioKey = options.scenarioKey ?? 'FATIGUE_AND_INJURY';

  if (!isMockDataEnabled() || scenarioKey === 'AI_UNAVAILABLE') {
    const snapshot = isMockDataEnabled()
      ? getMockMemberFitnessSnapshot({ ...options, scenarioKey })
      : null;
    return {
      ok: false,
      code: 'AI_UNAVAILABLE',
      snapshot,
      message:
        'Adaptive AI analysis is currently unavailable. Your active workout schedule in My Training remains unaffected.',
    };
  }

  const snapshot = getMockMemberFitnessSnapshot({
    memberId: options.memberId,
    gymId: options.gymId,
    gymName: options.gymName,
    scenarioKey,
  });

  const submittedDraftId = getSubmittedDraftId(options.memberId, options.gymId, scenarioKey);
  const recommendation = computeAdaptiveWorkoutRecommendation({
    snapshot,
    submittedDraftId,
  });

  return {
    ok: true,
    snapshot,
    recommendation,
  };
}

/**
 * Demonstrates FR-AI-16: creates a proposed plan-change draft for the assigned trainer's review
 * instead of mutating the member's active workout plan directly.
 */
export async function submitPlanChangeDraftForTrainerApproval(options: {
  memberId: string;
  memberName?: string;
  gymId: string;
  gymName: string;
  scenarioKey: RecommendationScenarioKey;
}): Promise<WorkoutRecommendationResult> {
  if (!options.memberId || !options.gymId) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      snapshot: null,
      message: 'Only the signed-in member can submit a plan-change review request.',
    };
  }

  if (!isMockDataEnabled() || options.scenarioKey === 'AI_UNAVAILABLE') {
    return {
      ok: false,
      code: 'AI_UNAVAILABLE',
      snapshot: null,
      message: 'Cannot queue trainer approval draft while the AI service is offline.',
    };
  }

  const snapshot = getMockMemberFitnessSnapshot({
    memberId: options.memberId,
    gymId: options.gymId,
    gymName: options.gymName,
    scenarioKey: options.scenarioKey,
  });

  const preCheck = computeAdaptiveWorkoutRecommendation({
    snapshot,
    submittedDraftId: getSubmittedDraftId(options.memberId, options.gymId, options.scenarioKey),
  });

  if (!preCheck.requiresTrainerApproval || !preCheck.proposedAdjustment) {
    return {
      ok: true,
      snapshot,
      recommendation: preCheck,
    };
  }

  const existingDraftId = getSubmittedDraftId(options.memberId, options.gymId, options.scenarioKey);
  const draftId = existingDraftId ?? `ai-draft-demo-${Date.now()}`;
  saveSubmittedDraftId(options.memberId, options.gymId, options.scenarioKey, draftId);

  const trainerId = snapshot.trainerId ?? 'demo-user-trainer';
  const memberName = options.memberName?.trim() || 'Mekdes Member';
  const initials = memberName
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const basePlan = createMockActiveWorkoutPlan({
    memberId: options.memberId,
    gymId: options.gymId,
  });
  const baseExercises: WorkoutExercise[] = getMockExercisesForPlan(basePlan.id).map((ex) => ({
    id: ex.id,
    day: ex.dayNumber,
    exercise: ex.name,
    sets: ex.targetSets,
    reps: ex.targetReps,
    restSeconds: ex.restSeconds,
    notes: ex.instructions ?? null,
  }));
  const nowIso = new Date().toISOString();

  const trainerPlanRecord: WorkoutPlan = {
    id: basePlan.id,
    trainerId,
    gymId: options.gymId,
    memberId: options.memberId,
    memberName,
    memberInitials: initials || 'MM',
    title: basePlan.title,
    goal: basePlan.goal,
    status: 'ACTIVE',
    origin: 'TRAINER',
    exercises: baseExercises,
    createdAt: basePlan.startDate,
    updatedAt: nowIso,
  };
  ensureMemberPlanForDraftApproval(trainerId, options.gymId, trainerPlanRecord);

  const proposedExercises: WorkoutExercise[] = baseExercises.map((ex, idx) => {
    if (
      options.scenarioKey === 'FATIGUE_AND_INJURY' &&
      ex.day === 1 &&
      ex.exercise === 'Goblet Squat'
    ) {
      return {
        id: `${draftId}-ex-${idx + 1}`,
        day: ex.day,
        exercise: 'Box Squat (above parallel)',
        sets: 2,
        reps: '8',
        restSeconds: 90,
        notes: 'Respects mild left-knee discomfort and 35-minute lower-body cap.',
      };
    }
    if (
      options.scenarioKey === 'FATIGUE_AND_INJURY' &&
      ex.day === 1 &&
      ex.exercise.startsWith('Split Squat')
    ) {
      return {
        id: `${draftId}-ex-${idx + 1}`,
        day: ex.day,
        exercise: 'Elevated Glute Bridge',
        sets: 2,
        reps: '10',
        restSeconds: 60,
        notes: 'Low-impact posterior chain swap.',
      };
    }
    return {
      ...ex,
      id: `${draftId}-ex-${idx + 1}`,
      notes:
        options.scenarioKey === 'MISSED_AND_PLATEAU' && idx === 0
          ? 'Repeat Week 3 loads before progressing.'
          : ex.notes,
    };
  });

  const draftRecord: AiDraft = {
    id: draftId,
    trainerId,
    gymId: options.gymId,
    kind: 'PLAN_CHANGE',
    memberId: options.memberId,
    memberName,
    title: preCheck.proposedAdjustment.targetPlanTitle,
    goal: basePlan.goal,
    rationale: preCheck.rationale,
    basedOn: preCheck.basedOn,
    targetPlanId: basePlan.id,
    exercises: proposedExercises,
    state: 'PENDING_REVIEW',
    createdAt: nowIso,
    updatedAt: nowIso,
    decidedAt: null,
    rejectionReason: null,
    resultPlanId: null,
  };
  upsertMemberSubmittedAiDraft(trainerId, options.gymId, draftRecord);

  const updatedRecommendation = computeAdaptiveWorkoutRecommendation({
    snapshot,
    submittedDraftId: draftId,
  });

  return {
    ok: true,
    snapshot,
    recommendation: updatedRecommendation,
  };
}

export async function getMemberAssistantPageData(context: {
  memberId: string;
  memberName: string;
  gymId?: string | null;
  gymName?: string | null;
}): Promise<MemberAssistantPageData> {
  if (!isMockDataEnabled()) {
    throw new MemberRecommendationsUnavailableError(
      'Member AI Assistant requires backend AI integration (FR-AI-12 / FR-AI-15) or mock demo mode.'
    );
  }

  const gymId = context.gymId ?? 'mock-gym-a';
  const gymName = context.gymName ?? 'Sample Gym A';
  const defaultScenarioKey: RecommendationScenarioKey = 'FATIGUE_AND_INJURY';

  const [chatbot, initialRecommendation] = await Promise.all([
    getMemberChatbotBootstrap({
      gymId,
      gymName,
      memberName: context.memberName,
    }),
    getMemberWorkoutRecommendation({
      memberId: context.memberId,
      gymId,
      gymName,
      scenarioKey: defaultScenarioKey,
    }),
  ]);

  return {
    gymId,
    gymName,
    memberId: context.memberId,
    memberName: context.memberName,
    suggestedQuestions: chatbot.suggestedQuestions,
    initialMessages: chatbot.initialMessages,
    knowledgeDocCount: chatbot.knowledgeDocCount,
    knowledgeLastIndexedAt: chatbot.knowledgeLastIndexedAt,
    defaultScenarioKey,
    scenarios: RECOMMENDATION_SCENARIO_OPTIONS,
    initialRecommendation,
  };
}
