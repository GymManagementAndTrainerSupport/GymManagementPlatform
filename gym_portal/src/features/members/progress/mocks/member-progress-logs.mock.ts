// ⚠️ DEVELOPMENT MOCK DATA — workout session logs over ~110 days showing
// completion trends, exercise progression, a slight deload dip, and single-log insufficient history.
import type { MemberProgressWorkoutLog } from '../types/member-progress.types';

function daysAgoSession(now: Date, daysBack: number): string {
  const copy = new Date(now);
  copy.setUTCHours(17, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() - daysBack);
  return copy.toISOString();
}

export function createMockProgressWorkoutLogs(
  options: {
    memberId?: string;
    gymId?: string;
    referenceDate?: Date;
  } = {}
): MemberProgressWorkoutLog[] {
  const now = options.referenceDate ?? new Date();
  const memberId = options.memberId ?? 'demo-user-member';
  const gymId = options.gymId ?? 'mock-gym-a';

  const entry = (
    id: string,
    daysBack: number,
    sessionLabel: string,
    status: MemberProgressWorkoutLog['status'],
    durationMinutes: number | null,
    exercises: MemberProgressWorkoutLog['exercises'],
    planTitle = 'Lower & Core Strength 4-Day',
    ownerMember = memberId
  ): MemberProgressWorkoutLog => ({
    id,
    memberId: ownerMember,
    gymId,
    loggedAt: daysAgoSession(now, daysBack),
    planTitle,
    sessionLabel,
    durationMinutes,
    status,
    exercises,
  });

  return [
    // Last 30 days (8 completed, 1 partial, 2 missed = 11 logged/scheduled sessions)
    entry('mpl-1', 1, 'Day 1 · Lower Body Strength', 'COMPLETED', 52, [
      { exerciseName: 'Goblet Squat', setsCompleted: 4, repsLabel: '10 reps', loadKg: 28 },
      { exerciseName: 'Barbell Hip Thrust', setsCompleted: 4, repsLabel: '10 reps', loadKg: 55 },
    ]),
    entry('mpl-2', 3, 'Day 3 · Posterior Chain & Push', 'COMPLETED', 48, [
      { exerciseName: 'Romanian Deadlift', setsCompleted: 3, repsLabel: '10 reps', loadKg: 40 },
    ]),
    entry('mpl-3', 5, 'Day 2 · Core & Hip Mobility', 'COMPLETED', 40, []),
    entry('mpl-4', 7, 'Day 1 · Lower Body Strength', 'COMPLETED', 50, [
      { exerciseName: 'Goblet Squat', setsCompleted: 4, repsLabel: '10 reps', loadKg: 26 },
      { exerciseName: 'Barbell Hip Thrust', setsCompleted: 4, repsLabel: '10 reps', loadKg: 52.5 },
    ]),
    entry('mpl-5', 10, 'Day 4 · Athletic Conditioning', 'PARTIAL', 30, [
      { exerciseName: 'Romanian Deadlift', setsCompleted: 3, repsLabel: '8 reps', loadKg: 45 },
    ]),
    entry('mpl-6', 13, 'Day 3 · Posterior Chain & Push', 'MISSED', null, []),
    entry('mpl-7', 15, 'Day 1 · Lower Body Strength', 'COMPLETED', 54, [
      { exerciseName: 'Goblet Squat', setsCompleted: 4, repsLabel: '10 reps', loadKg: 26 },
      { exerciseName: 'Barbell Hip Thrust', setsCompleted: 4, repsLabel: '10 reps', loadKg: 50 },
    ]),
    entry('mpl-8', 18, 'Day 4 · Athletic Conditioning', 'COMPLETED', 45, [
      // Logged only once so selecting Single-Arm Row cleanly shows insufficient historical trend
      { exerciseName: 'Single-Arm Row', setsCompleted: 3, repsLabel: '12 reps', loadKg: 14 },
    ]),
    entry('mpl-9', 21, 'Day 2 · Core & Hip Mobility', 'COMPLETED', 42, []),
    entry('mpl-10', 24, 'Day 3 · Posterior Chain & Push', 'COMPLETED', 47, [
      { exerciseName: 'Romanian Deadlift', setsCompleted: 3, repsLabel: '10 reps', loadKg: 45 },
    ]),
    entry('mpl-11', 27, 'Day 1 · Lower Body Strength', 'MISSED', null, []),

    // 31–90 days ago
    entry('mpl-12', 34, 'Day 1 · Lower Body Strength', 'COMPLETED', 50, [
      { exerciseName: 'Goblet Squat', setsCompleted: 3, repsLabel: '10 reps', loadKg: 24 },
      { exerciseName: 'Barbell Hip Thrust', setsCompleted: 4, repsLabel: '10 reps', loadKg: 47.5 },
    ]),
    entry('mpl-13', 41, 'Day 3 · Posterior Chain & Push', 'COMPLETED', 46, [
      { exerciseName: 'Romanian Deadlift', setsCompleted: 3, repsLabel: '10 reps', loadKg: 42.5 },
    ]),
    entry('mpl-14', 48, 'Day 1 · Lower Body Strength', 'COMPLETED', 49, [
      { exerciseName: 'Goblet Squat', setsCompleted: 3, repsLabel: '10 reps', loadKg: 22.5 },
      { exerciseName: 'Barbell Hip Thrust', setsCompleted: 3, repsLabel: '10 reps', loadKg: 45 },
    ]),
    entry(
      'mpl-15',
      56,
      'Day 2 · Core & Hip Mobility',
      'PARTIAL',
      32,
      [],
      'Foundational Mobility Block'
    ),
    entry(
      'mpl-16',
      64,
      'Day 1 · Foundational Hinge & Squat',
      'COMPLETED',
      48,
      [{ exerciseName: 'Goblet Squat', setsCompleted: 3, repsLabel: '12 reps', loadKg: 20 }],
      'Foundational Mobility Block'
    ),
    entry('mpl-17', 74, 'Day 3 · Pull & Core', 'MISSED', null, [], 'Foundational Mobility Block'),

    // 91–110 days ago
    entry(
      'mpl-18',
      96,
      'Day 1 · Onboarding Technique',
      'COMPLETED',
      44,
      [{ exerciseName: 'Goblet Squat', setsCompleted: 3, repsLabel: '10 reps', loadKg: 18 }],
      'Foundational Mobility Block'
    ),

    // Out-of-scope record belonging to another member
    entry(
      'mpl-other',
      2,
      'Other Member Session',
      'COMPLETED',
      60,
      [{ exerciseName: 'Goblet Squat', setsCompleted: 5, repsLabel: '5 reps', loadKg: 99 }],
      'Other Plan',
      'other-member-901'
    ),
  ];
}
