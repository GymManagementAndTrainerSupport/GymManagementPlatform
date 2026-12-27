// ⚠️ DEVELOPMENT SAMPLE DATA — fictional AI drafts, matching the three drafts the dashboard lists
// (draft-301…303). No AI runs here: these stand in for drafts the backend would generate
// (FR-AI-07, FR-AI-16). In memory on globalThis, per trainer, so decisions survive hot reloads.
import type { AiDraft } from '../types/ai-drafts.types';
import type { WorkoutExercise } from '../types/training-plans.types';

type Store = { drafts: AiDraft[] };

const rows = (id: string, list: [number, string, number, string, number | null, string?][]) =>
  list.map(([day, exercise, sets, reps, restSeconds, notes], index): WorkoutExercise => ({
    id: `${id}-ex-${index + 1}`,
    day,
    exercise,
    sets,
    reps,
    restSeconds,
    notes: notes ?? null,
  }));

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function seed(trainerId: string, gymId: string): AiDraft[] {
  const base = { trainerId, gymId, decidedAt: null, rejectionReason: null, resultPlanId: null };
  return [
    {
      ...base,
      id: 'draft-301',
      kind: 'PLAN_CHANGE',
      memberId: 'mem-104',
      memberName: 'Biniyam Tadesse',
      title: 'Full-Body Foundation',
      goal: 'Learn the main lifts',
      rationale:
        'Three scheduled sessions were missed in a row. Reducing weekly volume by about 20% for two weeks should make the plan easier to keep up with before progressing again.',
      basedOn: [
        'Workout logs: 3 missed sessions in a row',
        'Current plan: Full-Body Foundation',
        'Trainer constraint: keep 2 training days',
      ],
      targetPlanId: 'wp-304',
      exercises: rows('draft-301', [
        [1, 'Goblet squat', 2, '10', 90],
        [1, 'Push-ups', 3, '8–10', 60],
        [2, 'Dumbbell row', 2, '10', 60],
        [2, 'Glute bridge', 2, '12', 60, 'Added as a lighter lower-body option'],
      ]),
      state: 'PENDING_REVIEW',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      ...base,
      id: 'draft-302',
      kind: 'NEW_PLAN',
      memberId: 'mem-107',
      memberName: 'Liya Hailu',
      title: '8-Week Half-Marathon & Strength Hybrid',
      goal: 'Lose weight and build running endurance',
      rationale:
        'Generated for 4 available training days, beginner-to-intermediate experience and the knee comfort note in the fitness profile. Running volume builds slowly; jumping exercises are left out.',
      basedOn: [
        'Fitness profile: goal, 4 available days, intermediate experience',
        'Fitness profile: knee comfort note',
        'Branch equipment: treadmills, dumbbells, cable station',
      ],
      targetPlanId: null,
      exercises: rows('draft-302', [
        [1, 'Treadmill easy run', 1, '25 min', null, 'Conversational pace'],
        [1, 'Goblet squat', 3, '12', 75, 'Stop if the knee feels uncomfortable'],
        [2, 'Dumbbell Romanian deadlift', 3, '10', 90],
        [2, 'Cable row', 3, '12', 75],
        [3, 'Treadmill intervals', 6, '2 min steady / 1 min easy', null],
        [4, 'Long easy run', 1, '35 min', null],
        [4, 'Side plank', 3, '30 s each side', 45],
      ]),
      state: 'PENDING_REVIEW',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      ...base,
      id: 'draft-303',
      kind: 'PLAN_CHANGE',
      memberId: 'mem-101',
      memberName: 'Selamawit Bekele',
      title: 'Upper/Lower Strength Split',
      goal: 'Build strength',
      rationale:
        'Four weeks of consistent logs with all sets completed. Small load progressions on the main lifts and one extra set of rows are suggested for the next phase.',
      basedOn: [
        'Workout logs: 4 consistent weeks',
        'Measurements: steady bodyweight',
        'Current plan: Upper/Lower Strength Split',
      ],
      targetPlanId: 'wp-301',
      exercises: rows('draft-303', [
        [1, 'Barbell back squat', 5, '5', 180, 'Add 2.5 kg from last week'],
        [1, 'Romanian deadlift', 3, '8', 120],
        [2, 'Bench press', 5, '5', 150],
        [2, 'Seated cable row', 4, '10', 90],
        [3, 'Deadlift', 3, '5', 180],
        [4, 'Overhead press', 4, '8', 120],
      ]),
      state: 'NEEDS_REVISION',
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ];
}

export function mockDraftStore(trainerId: string, gymId: string): Store {
  const all = ((globalThis as { __mockAiDrafts?: Map<string, Store> }).__mockAiDrafts ??=
    new Map());
  const key = `${trainerId}:${gymId}`;
  let store = all.get(key);
  if (!store) {
    store = { drafts: seed(trainerId, gymId) };
    all.set(key, store);
  }
  return store;
}

export function upsertMemberSubmittedAiDraft(
  trainerId: string,
  gymId: string,
  draft: AiDraft
): void {
  const store = mockDraftStore(trainerId, gymId);
  const idx = store.drafts.findIndex((d) => d.id === draft.id);
  if (idx >= 0) {
    store.drafts[idx] = draft;
  } else {
    store.drafts.unshift(draft);
  }
}

/** Adds a draft the (sample) generator produced. */
export function addSampleDraft(trainerId: string, gymId: string, draft: AiDraft): void {
  mockDraftStore(trainerId, gymId).drafts.push(draft);
}
