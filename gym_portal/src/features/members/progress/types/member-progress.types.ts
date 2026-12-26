import type { ProgressTimeRange } from '@/shared/utils/progress-metrics';

export type { ProgressTimeRange };

export type MeasurementMetricKey =
  | 'weightKg'
  | 'bodyFatPercent'
  | 'waistCm'
  | 'chestCm'
  | 'hipsCm'
  | 'armCm'
  | 'thighCm';

export type MeasurementRecorderRole = 'TRAINER' | 'MEMBER';

/** Aligned with SRS FR-PRG-01, FR-PRG-02, FR-PRG-07. */
export type MemberBodyMeasurementRecord = {
  id: string;
  memberId: string;
  gymId: string;
  recordedAt: string;
  recordedByRole: MeasurementRecorderRole;
  recordedByName: string;
  weightKg: number | null;
  heightCm: number | null;
  bodyFatPercent: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  notes: string | null;
};

/** Aligned with SRS FR-ATT check-in records scoped to the member & gym. */
export type MemberAttendanceRecord = {
  id: string;
  memberId: string;
  gymId: string;
  checkInAt: string;
  branchName: string;
};

export type MemberProgressWorkoutStatus = 'COMPLETED' | 'PARTIAL' | 'MISSED';

export type MemberLoggedExercisePerformance = {
  exerciseName: string;
  setsCompleted: number;
  repsLabel: string;
  loadKg: number | null;
};

/** Aligned with SRS FR-PRG-03 & FR-PRG-10. */
export type MemberProgressWorkoutLog = {
  id: string;
  memberId: string;
  gymId: string;
  loggedAt: string;
  planTitle: string;
  sessionLabel: string;
  durationMinutes: number | null;
  status: MemberProgressWorkoutStatus;
  exercises: MemberLoggedExercisePerformance[];
};

export type MeasurementMetricMeta = {
  key: MeasurementMetricKey;
  label: string;
  unit: string;
};

export type ComputedOverviewSummary = {
  completedWorkouts: number;
  scheduledWorkouts: number;
  completionRatePercent: number | null;
  checkInsCount: number;
  expectedCheckIns: number;
  attendanceRatePercent: number | null;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
  latestBodyFatPercent: number | null;
  bodyFatDeltaPercent: number | null;
  latestRecordedAt: string | null;
  periodStartIso: string | null;
  periodEndIso: string | null;
};

export type WeeklyConsistencyBucket = {
  weekStartIso: string;
  weekLabel: string;
  completed: number;
  partial: number;
  missed: number;
  total: number;
};

export type ExercisePerformanceOption = {
  exerciseName: string;
  unit: 'kg' | 'sets';
  sessionCount: number;
  latestValue: number | null;
  deltaValue: number | null;
  points: {
    id: string;
    loggedAt: string;
    value: number;
  }[];
};

export type ComputedMemberProgressView = {
  range: ProgressTimeRange;
  overview: ComputedOverviewSummary;
  measurementsNewestFirst: MemberBodyMeasurementRecord[];
  workoutLogsNewestFirst: MemberProgressWorkoutLog[];
  weeklyConsistency: WeeklyConsistencyBucket[];
  availableMetrics: MeasurementMetricKey[];
  exerciseSeries: ExercisePerformanceOption[];
};

export type MemberProgressPageData = {
  generatedAt: string;
  memberId: string;
  memberName: string;
  gymId: string;
  gymName: string;
  activePlanTitle: string | null;
  initialRange: ProgressTimeRange;
  measurements: MemberBodyMeasurementRecord[];
  workoutLogs: MemberProgressWorkoutLog[];
  attendance: MemberAttendanceRecord[];
  source: 'mock' | 'api';
};

export type RecordMeasurementInput = {
  recordedDate?: string;
  weightKg?: number | null;
  heightCm?: number | null;
  bodyFatPercent?: number | null;
  chestCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  armCm?: number | null;
  thighCm?: number | null;
  notes?: string | null;
};

export type RecordMeasurementResult =
  | { ok: true; record: MemberBodyMeasurementRecord }
  | { ok: false; message: string };
