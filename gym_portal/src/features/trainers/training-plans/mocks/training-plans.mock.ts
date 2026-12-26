// ⚠️ DEVELOPMENT SAMPLE DATA — fictional workout plans for the demo trainer's assigned members.
// Used only through the training plans service when mock data is enabled. Kept in memory on
// globalThis so creating, editing and archiving survive hot reloads (not server restarts). One plan
// belongs to another trainer on purpose: the service must never show it.
import type { WorkoutExercise, WorkoutPlan } from '../types/training-plans.types';

type Store = { plans: WorkoutPlan[]; seq: number };

const exercises = (
  planId: string,
  rows: [number, string, number, string, number | null, string?][]
) =>
  rows.map(([day, exercise, sets, reps, restSeconds, notes], index): WorkoutExercise => ({
    id: `${planId}-ex-${index + 1}`,
    day,
    exercise,
    sets,
    reps,
    restSeconds,
    notes: notes ?? null,
  }));

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function seed(trainerId: string, gymId: string): WorkoutPlan[] {
  const plan = (
    id: string,
    memberId: string,
    memberName: string,
    title: string,
    goal: string,
    status: WorkoutPlan['status'],
    origin: WorkoutPlan['origin'],
    createdDaysAgo: number,
    rows: Parameters<typeof exercises>[1],
    owner = trainerId
  ): WorkoutPlan => ({
    id,
    trainerId: owner,
    gymId,
    memberId,
    memberName,
    memberInitials: memberName
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    title,
    goal,
    status,
    origin,
    exercises: exercises(id, rows),
    createdAt: daysAgo(createdDaysAgo),
    updatedAt: daysAgo(Math.max(0, createdDaysAgo - 3)),
  });

  return [
    plan(
      'wp-301',
      'mem-101',
      'Selamawit Bekele',
      'Upper/Lower Strength Split',
      'Build strength',
      'ACTIVE',
      'TRAINER',
      40,
      [
        [1, 'Barbell back squat', 4, '6', 150, 'Keep depth to parallel'],
        [1, 'Romanian deadlift', 3, '8', 120],
        [2, 'Bench press', 4, '6', 150],
        [2, 'Seated cable row', 3, '10', 90],
        [3, 'Deadlift', 3, '5', 180],
        [4, 'Overhead press', 4, '8', 120],
      ]
    ),
    plan(
      'wp-302',
      'mem-102',
      'Dawit Tesfaye',
      'Lean Hypertrophy 4-Day',
      'Gain muscle',
      'ACTIVE',
      'AI_APPROVED',
      21,
      [
        [1, 'Incline dumbbell press', 4, '8–12', 90],
        [1, 'Lat pulldown', 4, '10', 90],
        [2, 'Leg press', 4, '12', 120],
        [2, 'Walking lunges', 3, '12 each leg', 90],
        [3, 'Dumbbell shoulder press', 3, '10', 90],
        [4, 'Hip thrust', 4, '10', 90],
      ]
    ),
    plan(
      'wp-303',
      'mem-103',
      'Hanna Girma',
      'Functional Conditioning',
      'Improve endurance',
      'ACTIVE',
      'TRAINER',
      55,
      [
        [1, 'Rowing machine', 1, '20 min', null, 'Steady pace'],
        [1, 'Kettlebell swings', 4, '15', 60],
        [2, 'Box step-ups', 3, '12 each leg', 60],
        [3, 'Battle ropes', 5, '30 s', 45],
      ]
    ),
    plan(
      'wp-304',
      'mem-104',
      'Biniyam Tadesse',
      'Full-Body Foundation',
      'Learn the main lifts',
      'DRAFT',
      'TRAINER',
      4,
      [
        [1, 'Goblet squat', 3, '10', 90],
        [1, 'Push-ups', 3, '8–10', 60],
        [2, 'Dumbbell row', 3, '10', 60],
      ]
    ),
    plan(
      'wp-305',
      'mem-105',
      'Ruth Alemayehu',
      'Athletic Mobility & Core',
      'Mobility & recovery',
      'ACTIVE',
      'TRAINER',
      33,
      [
        [1, 'Dead bug', 3, '10', 45],
        [1, 'Hip 90/90 switches', 3, '8 each side', 30],
        [2, 'Side plank', 3, '30 s', 30],
      ]
    ),
    plan(
      'wp-306',
      'mem-106',
      'Natnael Kebede',
      '5x5 Compound Progression',
      'Build strength',
      'ACTIVE',
      'TRAINER',
      90,
      [
        [1, 'Squat', 5, '5', 180],
        [1, 'Bench press', 5, '5', 180],
        [2, 'Squat', 5, '5', 180],
        [2, 'Overhead press', 5, '5', 180],
      ]
    ),
    plan(
      'wp-307',
      'mem-106',
      'Natnael Kebede',
      'Beginner Strength Block',
      'Build strength',
      'ARCHIVED',
      'TRAINER',
      190,
      [
        [1, 'Leg press', 3, '10', 90],
        [2, 'Machine chest press', 3, '10', 90],
      ]
    ),
    plan(
      'wp-308',
      'mem-107',
      'Liya Hailu',
      'Endurance & Conditioning',
      'Lose weight',
      'DRAFT',
      'TRAINER',
      2,
      [
        [1, 'Treadmill intervals', 8, '1 min fast / 1 min easy', null],
        [2, 'Circuit: squats, push-ups, rows', 3, '12', 60],
      ]
    ),
    plan(
      'wp-309',
      'mem-108',
      'Ermias Desta',
      'Posture & Back Strength',
      'Improve posture',
      'ACTIVE',
      'TRAINER',
      26,
      [
        [1, 'Face pulls', 3, '15', 60],
        [1, 'Bird dog', 3, '10 each side', 45],
        [2, 'Back extension', 3, '12', 60],
      ]
    ),
    plan(
      'wp-901',
      'mem-901',
      'Sample Other Trainer Client',
      'Not Yours',
      'Hidden',
      'ACTIVE',
      'TRAINER',
      10,
      [[1, 'Hidden exercise', 1, '1', null]],
      'demo-user-other-trainer'
    ),
  ];
}

/** The in-memory sample store for one trainer and gym (seeded on first use). */
export function mockPlanStore(trainerId: string, gymId: string): Store {
  const all = ((globalThis as { __mockWorkoutPlans?: Map<string, Store> }).__mockWorkoutPlans ??=
    new Map());
  const key = `${trainerId}:${gymId}`;
  let store = all.get(key);
  if (!store) {
    store = { plans: seed(trainerId, gymId), seq: 400 };
    all.set(key, store);
  }
  return store;
}

export function ensureMemberPlanForDraftApproval(
  trainerId: string,
  gymId: string,
  plan: WorkoutPlan
): void {
  const store = mockPlanStore(trainerId, gymId);
  if (!store.plans.some((p) => p.id === plan.id)) {
    store.plans.push(plan);
  }
}
