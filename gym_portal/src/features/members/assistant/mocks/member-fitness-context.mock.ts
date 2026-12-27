// ⚠️ DEVELOPMENT MOCK DATA — fitness history scenarios & in-memory FR-AI-16 trainer review
// state for the Member AI Assistant Adaptive Recommendations demonstration.
import type {
  MockMemberFitnessSnapshot,
  RecommendationScenarioKey,
  RecommendationScenarioOption,
} from '../types/member-assistant.types';

export const RECOMMENDATION_SCENARIO_OPTIONS: RecommendationScenarioOption[] = [
  {
    key: 'STEADY_PROGRESS',
    label: 'Steady Progress',
    shortHint: '4/4 sessions logged, progressing weights',
  },
  {
    key: 'MISSED_AND_PLATEAU',
    label: 'Missed & Plateau',
    shortHint: '2 missed sessions + 3-session squat plateau',
  },
  {
    key: 'FATIGUE_AND_INJURY',
    label: 'Knee Constraint',
    shortHint: 'Mild knee soreness + trainer constraint active',
  },
  {
    key: 'INSUFFICIENT_DATA',
    label: 'Insufficient Data',
    shortHint: 'Only 1 session logged, no recent check-ins',
  },
  {
    key: 'AI_UNAVAILABLE',
    label: 'Service Offline',
    shortHint: 'AI service temporarily unreachable',
  },
];

// In-memory store for FR-AI-16 trainer approval proposals during the current dev session.
const submittedDraftsStore = new Map<string, string>();

export function getSubmittedDraftId(
  memberId: string,
  gymId: string,
  scenarioKey: RecommendationScenarioKey
): string | null {
  return submittedDraftsStore.get(`${memberId}:${gymId}:${scenarioKey}`) ?? null;
}

export function saveSubmittedDraftId(
  memberId: string,
  gymId: string,
  scenarioKey: RecommendationScenarioKey,
  draftId: string
): void {
  submittedDraftsStore.set(`${memberId}:${gymId}:${scenarioKey}`, draftId);
}

export function resetMockRecommendationDrafts(): void {
  submittedDraftsStore.clear();
}

export function getMockMemberFitnessSnapshot(options: {
  memberId: string;
  gymId: string;
  gymName: string;
  scenarioKey?: RecommendationScenarioKey;
}): MockMemberFitnessSnapshot {
  const scenarioKey = options.scenarioKey ?? 'FATIGUE_AND_INJURY';
  const base = {
    memberId: options.memberId,
    gymId: options.gymId,
    gymName: options.gymName,
    activePlanId: 'wplan-demo-1',
    activePlanTitle: 'Lower & Core Strength 4-Day',
    trainerId: 'demo-user-trainer',
    trainerName: 'Yonas Trainer',
    fitnessGoal: 'Lower-body strength, hip stability & waist reduction',
  };

  switch (scenarioKey) {
    case 'STEADY_PROGRESS':
      return {
        ...base,
        scenarioKey,
        label: 'Steady Progress',
        scenarioDescription: 'All scheduled workouts completed with consistent load increases.',
        completedSessionsLast14Days: 8,
        scheduledSessionsLast14Days: 8,
        missedSessionsLast14Days: 0,
        consecutiveMissedSessions: 0,
        exerciseTrend: 'IMPROVING',
        recentExercisesSummary: 'Goblet Squat moved 20 kg → 22.5 kg for 3×10 cleanly.',
        measurementDeltaSummary: 'Weight 64.2 kg (-0.7 kg vs last check-in); Waist 72.0 cm.',
        trainerConstraints: ['Maintain 90 s rest on compound lifts'],
        recordedInjuries: [],
      };

    case 'MISSED_AND_PLATEAU':
      return {
        ...base,
        scenarioKey,
        label: 'Missed & Plateau',
        scenarioDescription: 'Two recent missed sessions paired with stalled squat progression.',
        completedSessionsLast14Days: 4,
        scheduledSessionsLast14Days: 8,
        missedSessionsLast14Days: 4,
        consecutiveMissedSessions: 2,
        exerciseTrend: 'PLATEAU',
        recentExercisesSummary: 'Goblet Squat & RDL stayed at 20 kg × 8 across the last 3 logs.',
        measurementDeltaSummary: 'Weight unchanged at 64.9 kg across 2 checks.',
        trainerConstraints: ['Keep training at 4 days/week maximum'],
        recordedInjuries: [],
      };

    case 'FATIGUE_AND_INJURY':
      return {
        ...base,
        scenarioKey,
        label: 'Knee Constraint',
        scenarioDescription:
          'Recent fatigue after a missed session plus a recorded left-knee discomfort note.',
        completedSessionsLast14Days: 5,
        scheduledSessionsLast14Days: 8,
        missedSessionsLast14Days: 3,
        consecutiveMissedSessions: 1,
        exerciseTrend: 'FATIGUED',
        recentExercisesSummary:
          'Lower-body sets dropped from 10 reps to 7 reps; noted mild knee strain on squats.',
        measurementDeltaSummary: 'Weight 64.2 kg (-1.3 kg over 30 days).',
        trainerConstraints: [
          'Max 35 min lower-body volume per session',
          'Avoid deep weighted knee flexion until cleared',
        ],
        recordedInjuries: ['Mild left-knee discomfort noted during squat warmup'],
      };

    case 'INSUFFICIENT_DATA':
      return {
        ...base,
        scenarioKey,
        label: 'Insufficient Data',
        scenarioDescription: 'New training block with too few logs to compute an adaptation.',
        completedSessionsLast14Days: 1,
        scheduledSessionsLast14Days: 2,
        missedSessionsLast14Days: 0,
        consecutiveMissedSessions: 0,
        exerciseTrend: 'INSUFFICIENT',
        recentExercisesSummary: 'Only 1 onboarding workout logged so far.',
        measurementDeltaSummary: null,
        trainerConstraints: ['Complete baseline form check first'],
        recordedInjuries: [],
      };

    case 'AI_UNAVAILABLE':
      return {
        ...base,
        scenarioKey,
        label: 'Service Offline',
        scenarioDescription:
          'Normal training features remain available when AI analysis is offline.',
        completedSessionsLast14Days: 6,
        scheduledSessionsLast14Days: 8,
        missedSessionsLast14Days: 2,
        consecutiveMissedSessions: 0,
        exerciseTrend: 'IMPROVING',
        recentExercisesSummary: 'Steady progress on core and posterior chain.',
        measurementDeltaSummary: 'Weight 64.2 kg.',
        trainerConstraints: ['Standard supervision'],
        recordedInjuries: [],
      };
  }
}
