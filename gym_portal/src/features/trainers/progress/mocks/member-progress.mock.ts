// ⚠️ DEVELOPMENT SAMPLE DATA — fictional body measurement records and workout logs for the
// demo trainer's assigned members. Used only through member-progress.service.ts and
// ai-progress-insights.service.ts when mock data is enabled. Out-of-scope records (`mem-901`) are
// included on purpose to verify trainer isolation.
import type { BodyMeasurementRecord, WorkoutProgressLog } from '../types/member-progress.types';

function daysAgo(now: Date, days: number, hour = 10): string {
  const copy = new Date(now);
  copy.setUTCHours(hour, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() - days);
  return copy.toISOString();
}

export function createMockMemberMeasurements(
  options: { trainerId?: string; gymId?: string; referenceDate?: Date } = {}
): BodyMeasurementRecord[] {
  const now = options.referenceDate ?? new Date();
  const trainerId = options.trainerId ?? 'demo-user-trainer';
  const gymId = options.gymId ?? 'mock-gym-a';

  const row = (
    id: string,
    memberId: string,
    daysBack: number,
    weightKg: number | null,
    bodyFatPercent: number | null,
    waistCm: number | null,
    chestCm: number | null,
    notes: string | null = null,
    owner = trainerId
  ): BodyMeasurementRecord => ({
    id,
    trainerId: owner,
    gymId,
    memberId,
    recordedAt: daysAgo(now, daysBack, 9),
    weightKg,
    bodyFatPercent,
    waistCm,
    chestCm,
    notes,
  });

  return [
    // Selamawit Bekele (mem-101) — clear steady progress across 64 days
    row('ms-101-4', 'mem-101', 2, 64.2, 22.8, 72.0, 91.5, 'Consistent strength phase weight.'),
    row('ms-101-3', 'mem-101', 15, 64.9, 23.2, 72.8, 91.5),
    row('ms-101-2', 'mem-101', 28, 65.8, 23.9, 74.0, 91.0, 'Baseline monthly check-in.'),
    row('ms-101-1', 'mem-101', 64, 66.5, 24.6, 75.2, 91.0),

    // Dawit Tesfaye (mem-102) — possible plateau across recent 3 measurements
    row(
      'ms-102-3',
      'mem-102',
      4,
      75.6,
      15.2,
      80.5,
      102.0,
      'Weight and waist unchanged from mid-month.'
    ),
    row('ms-102-2', 'mem-102', 14, 75.6, 15.2, 80.5, 102.0),
    row('ms-102-1', 'mem-102', 26, 75.5, 15.3, 80.5, 101.8),

    // Hanna Girma (mem-103) — older measurements outside 30d window
    row('ms-103-2', 'mem-103', 38, 61.2, 24.1, 70.5, 88.0),
    row('ms-103-1', 'mem-103', 72, 62.0, 24.9, 71.5, 88.0),

    // Ruth Alemayehu (mem-105) — single baseline measurement only (inconsistent attendance scenario)
    row('ms-105-1', 'mem-105', 22, 58.4, 21.5, 68.0, 86.0, 'Initial mobility & baseline check.'),

    // Natnael Kebede (mem-106) — clear strength & lean mass progression
    row('ms-106-3', 'mem-106', 3, 81.2, 16.0, 84.0, 107.0),
    row('ms-106-2', 'mem-106', 26, 80.0, 16.8, 84.5, 105.5),
    row('ms-106-1', 'mem-106', 60, 79.1, 17.2, 85.0, 104.5),

    // Liya Hailu (mem-107) — fat loss focus
    row('ms-107-3', 'mem-107', 5, 67.1, 25.4, 75.5, 92.0),
    row('ms-107-2', 'mem-107', 21, 68.0, 26.5, 76.5, 92.5),
    row('ms-107-1', 'mem-107', 49, 69.4, 27.6, 78.0, 93.0),

    // mem-104 (Biniyam) & mem-108 (Ermias) have 0 measurement records.

    // Another trainer's member: must be excluded by services
    row('ms-901-1', 'mem-901', 5, 70.0, 18.0, 78.0, 96.0, null, 'demo-user-other-trainer'),
  ];
}

export function createMockWorkoutProgressLogs(
  options: { trainerId?: string; gymId?: string; referenceDate?: Date } = {}
): WorkoutProgressLog[] {
  const now = options.referenceDate ?? new Date();
  const trainerId = options.trainerId ?? 'demo-user-trainer';
  const gymId = options.gymId ?? 'mock-gym-a';

  const log = (
    id: string,
    memberId: string,
    daysBack: number,
    planTitle: string,
    sessionLabel: string,
    status: WorkoutProgressLog['status'],
    durationMinutes: number | null,
    exercises: WorkoutProgressLog['exercises'],
    notes: string | null = null,
    owner = trainerId
  ): WorkoutProgressLog => ({
    id,
    trainerId: owner,
    gymId,
    memberId,
    loggedAt: daysAgo(now, daysBack, 17),
    planTitle,
    sessionLabel,
    durationMinutes,
    status,
    exercises,
    notes,
  });

  return [
    // Selamawit Bekele (mem-101) — Clear progress: completion rose 2/3 -> 3/3, squat rose 65 -> 72.5 kg
    log(
      'wl-101-6',
      'mem-101',
      1,
      'Upper/Lower Strength Split',
      'Day 1 · Lower Strength',
      'COMPLETED',
      58,
      [
        { exercise: 'Barbell back squat', setsCompleted: 4, reps: '6', loadKg: 72.5 },
        { exercise: 'Romanian deadlift', setsCompleted: 3, reps: '8', loadKg: 65 },
      ],
      'Hit top set cleanly at parallel depth.'
    ),
    log(
      'wl-101-5',
      'mem-101',
      5,
      'Upper/Lower Strength Split',
      'Day 2 · Upper Push/Pull',
      'COMPLETED',
      55,
      [
        { exercise: 'Bench press', setsCompleted: 4, reps: '6', loadKg: 45 },
        { exercise: 'Seated cable row', setsCompleted: 3, reps: '10', loadKg: 42 },
      ]
    ),
    log(
      'wl-101-4',
      'mem-101',
      10,
      'Upper/Lower Strength Split',
      'Day 3 · Posterior Chain',
      'COMPLETED',
      54,
      [
        { exercise: 'Barbell back squat', setsCompleted: 4, reps: '6', loadKg: 70 },
        { exercise: 'Deadlift', setsCompleted: 3, reps: '5', loadKg: 85 },
      ]
    ),
    log(
      'wl-101-3',
      'mem-101',
      18,
      'Upper/Lower Strength Split',
      'Day 1 · Lower Strength',
      'COMPLETED',
      52,
      [
        { exercise: 'Barbell back squat', setsCompleted: 4, reps: '6', loadKg: 67.5 },
        { exercise: 'Romanian deadlift', setsCompleted: 3, reps: '8', loadKg: 60 },
      ]
    ),
    log(
      'wl-101-2',
      'mem-101',
      23,
      'Upper/Lower Strength Split',
      'Day 2 · Upper Push/Pull',
      'MISSED',
      null,
      [],
      'Missed scheduled upper-body session.'
    ),
    log(
      'wl-101-1',
      'mem-101',
      27,
      'Upper/Lower Strength Split',
      'Day 1 · Lower Strength',
      'COMPLETED',
      50,
      [{ exercise: 'Barbell back squat', setsCompleted: 4, reps: '6', loadKg: 65 }]
    ),

    // Dawit Tesfaye (mem-102) — Possible plateau: steady completion, incline press unchanged at 26 kg across 3 sessions
    log(
      'wl-102-4',
      'mem-102',
      2,
      'Lean Hypertrophy 4-Day',
      'Day 1 · Upper Hypertrophy',
      'COMPLETED',
      64,
      [
        { exercise: 'Incline dumbbell press', setsCompleted: 4, reps: '10', loadKg: 26 },
        { exercise: 'Lat pulldown', setsCompleted: 4, reps: '10', loadKg: 58 },
      ]
    ),
    log(
      'wl-102-3',
      'mem-102',
      9,
      'Lean Hypertrophy 4-Day',
      'Day 1 · Upper Hypertrophy',
      'COMPLETED',
      62,
      [
        { exercise: 'Incline dumbbell press', setsCompleted: 4, reps: '10', loadKg: 26 },
        { exercise: 'Lat pulldown', setsCompleted: 4, reps: '10', loadKg: 58 },
      ]
    ),
    log(
      'wl-102-2',
      'mem-102',
      16,
      'Lean Hypertrophy 4-Day',
      'Day 2 · Lower Volume',
      'PARTIAL',
      45,
      [{ exercise: 'Leg press', setsCompleted: 4, reps: '12', loadKg: 140 }],
      'Wrapped early before walking lunges.'
    ),
    log(
      'wl-102-1',
      'mem-102',
      23,
      'Lean Hypertrophy 4-Day',
      'Day 1 · Upper Hypertrophy',
      'COMPLETED',
      60,
      [
        { exercise: 'Incline dumbbell press', setsCompleted: 4, reps: '10', loadKg: 26 },
        { exercise: 'Hip thrust', setsCompleted: 4, reps: '10', loadKg: 95 },
      ]
    ),

    // Hanna Girma (mem-103) — older sessions (30d filter shows empty, 90d shows 2 sessions)
    log(
      'wl-103-2',
      'mem-103',
      34,
      'Functional Conditioning',
      'Day 1 · Engine Work',
      'COMPLETED',
      45,
      [
        { exercise: 'Rowing machine', setsCompleted: 1, reps: '20 min', loadKg: null },
        { exercise: 'Kettlebell swings', setsCompleted: 4, reps: '15', loadKg: 16 },
      ]
    ),
    log(
      'wl-103-1',
      'mem-103',
      42,
      'Functional Conditioning',
      'Day 2 · Circuit',
      'MISSED',
      null,
      [],
      'Missed scheduled session.'
    ),

    // Ruth Alemayehu (mem-105) — Inconsistent attendance & workout completion drop (earlier 2/2 -> latest 0/3)
    log(
      'wl-105-5',
      'mem-105',
      3,
      'Athletic Mobility & Core',
      'Day 1 · Core Stability',
      'MISSED',
      null,
      [],
      'No check-in for scheduled session.'
    ),
    log(
      'wl-105-4',
      'mem-105',
      8,
      'Athletic Mobility & Core',
      'Day 2 · Lateral Core',
      'MISSED',
      null,
      [],
      'Skipped due to schedule conflict.'
    ),
    log(
      'wl-105-3',
      'mem-105',
      14,
      'Athletic Mobility & Core',
      'Day 1 · Core Stability',
      'PARTIAL',
      22,
      [{ exercise: 'Dead bug', setsCompleted: 2, reps: '8', loadKg: null }],
      'Stopped early after warm-up.'
    ),
    log(
      'wl-105-2',
      'mem-105',
      21,
      'Athletic Mobility & Core',
      'Day 1 · Core Stability',
      'COMPLETED',
      40,
      [
        { exercise: 'Dead bug', setsCompleted: 3, reps: '10', loadKg: null },
        { exercise: 'Hip 90/90 switches', setsCompleted: 3, reps: '8 each side', loadKg: null },
      ]
    ),
    log(
      'wl-105-1',
      'mem-105',
      26,
      'Athletic Mobility & Core',
      'Day 2 · Lateral Core',
      'COMPLETED',
      38,
      [{ exercise: 'Side plank', setsCompleted: 3, reps: '30 s', loadKg: null }]
    ),

    // Natnael Kebede (mem-106)
    log(
      'wl-106-3',
      'mem-106',
      1,
      '5x5 Compound Progression',
      'Day 1 · Squat & Bench',
      'COMPLETED',
      70,
      [
        { exercise: 'Squat', setsCompleted: 5, reps: '5', loadKg: 115 },
        { exercise: 'Bench press', setsCompleted: 5, reps: '5', loadKg: 82.5 },
      ]
    ),
    log(
      'wl-106-2',
      'mem-106',
      6,
      '5x5 Compound Progression',
      'Day 2 · Squat & Press',
      'COMPLETED',
      68,
      [
        { exercise: 'Squat', setsCompleted: 5, reps: '5', loadKg: 112.5 },
        { exercise: 'Overhead press', setsCompleted: 5, reps: '5', loadKg: 57.5 },
      ]
    ),
    log(
      'wl-106-1',
      'mem-106',
      16,
      '5x5 Compound Progression',
      'Day 1 · Squat & Bench',
      'COMPLETED',
      66,
      [
        { exercise: 'Squat', setsCompleted: 5, reps: '5', loadKg: 110 },
        { exercise: 'Bench press', setsCompleted: 5, reps: '5', loadKg: 80 },
      ]
    ),

    // Liya Hailu (mem-107)
    log(
      'wl-107-3',
      'mem-107',
      2,
      'Endurance & Conditioning',
      'Day 1 · Treadmill Intervals',
      'COMPLETED',
      42,
      [
        {
          exercise: 'Treadmill intervals',
          setsCompleted: 8,
          reps: '1 min fast / 1 min easy',
          loadKg: null,
        },
      ]
    ),
    log(
      'wl-107-2',
      'mem-107',
      9,
      'Endurance & Conditioning',
      'Day 2 · Full-Body Circuit',
      'COMPLETED',
      45,
      [{ exercise: 'Circuit: squats, push-ups, rows', setsCompleted: 3, reps: '12', loadKg: null }]
    ),

    // Ermias Desta (mem-108) — sparse workout log only, no measurements
    log(
      'wl-108-2',
      'mem-108',
      4,
      'Posture & Back Strength',
      'Day 1 · Upper Back',
      'COMPLETED',
      40,
      [
        { exercise: 'Face pulls', setsCompleted: 3, reps: '15', loadKg: 18 },
        { exercise: 'Bird dog', setsCompleted: 3, reps: '10 each side', loadKg: null },
      ]
    ),

    // mem-104 (Biniyam) intentionally has 0 workout logs to demonstrate insufficient data state.

    // Another trainer's member: must be excluded
    log(
      'wl-901-1',
      'mem-901',
      2,
      'Hidden Plan',
      'Day 1',
      'COMPLETED',
      30,
      [],
      null,
      'demo-user-other-trainer'
    ),
  ];
}

const trainerMeasurementStore = new Map<string, BodyMeasurementRecord[]>();

export function getMockTrainerMeasurementsStore(options: {
  trainerId: string;
  gymId: string;
  referenceDate?: Date;
}): BodyMeasurementRecord[] {
  const key = `${options.trainerId}:${options.gymId}`;
  let store = trainerMeasurementStore.get(key);
  if (!store) {
    store = createMockMemberMeasurements(options);
    trainerMeasurementStore.set(key, store);
  }
  return store;
}

export function appendMockTrainerMeasurement(
  trainerId: string,
  gymId: string,
  record: BodyMeasurementRecord
): void {
  const key = `${trainerId}:${gymId}`;
  const current = trainerMeasurementStore.get(key) ?? [];
  trainerMeasurementStore.set(key, [record, ...current]);
}

export function supersedeMockTrainerMeasurement(
  trainerId: string,
  gymId: string,
  oldRecordId: string,
  replacement: BodyMeasurementRecord
): void {
  const key = `${trainerId}:${gymId}`;
  const current = trainerMeasurementStore.get(key) ?? [];
  const updated = current.map((item) =>
    item.id === oldRecordId ? { ...item, supersededById: replacement.id } : item
  );
  trainerMeasurementStore.set(key, [replacement, ...updated]);
}

export function resetMockTrainerProgressStore(): void {
  trainerMeasurementStore.clear();
}
