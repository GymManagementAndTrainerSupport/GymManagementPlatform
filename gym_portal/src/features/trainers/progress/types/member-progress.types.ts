// Trainer Portal Member Progress types, aligned with SRS v2.0 (FR-PRG, FR-LOG, FR-RPT-11,
// FR-TRN-03). Trainers only view progress for members assigned to them within their active gym.
import type { ProgressTimeRange } from '@/shared/utils/progress-metrics';

export type { ProgressTimeRange };

export type WorkoutSessionStatus = 'COMPLETED' | 'PARTIAL' | 'MISSED';

export type BodyMeasurementRecord = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  recordedAt: string;
  weightKg: number | null;
  heightCm?: number | null;
  bodyFatPercent: number | null;
  waistCm: number | null;
  chestCm: number | null;
  hipsCm?: number | null;
  armCm?: number | null;
  thighCm?: number | null;
  notes: string | null;
  supersededById?: string | null;
  correctedFromId?: string | null;
};

export type LoggedExerciseSummary = {
  exercise: string;
  setsCompleted: number;
  reps: string;
  loadKg: number | null;
};

export type WorkoutProgressLog = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  loggedAt: string;
  planTitle: string;
  sessionLabel: string;
  durationMinutes: number | null;
  status: WorkoutSessionStatus;
  exercises: LoggedExerciseSummary[];
  notes: string | null;
};

export type ProgressMemberSummary = {
  id: string;
  fullName: string;
  initials: string;
  memberCode: string;
  branchName: string;
  fitnessGoal: string | null;
  activePlanTitle: string | null;
  lastCheckInAt: string | null;
};

export type MeasurementDeltas = {
  weightKg: number | null;
  bodyFatPercent: number | null;
  waistCm: number | null;
};

export type ProgressOverviewMetrics = {
  completedWorkouts: number;
  scheduledWorkouts: number;
  completionRatePercent: number | null;
  sessionsPerWeek: number | null;
  measurementCount: number;
  latestWeightKg: number | null;
  latestBodyFatPercent: number | null;
  measurementDeltas: MeasurementDeltas;
};

export type MemberProgressDetail = {
  member: ProgressMemberSummary;
  range: ProgressTimeRange;
  overview: ProgressOverviewMetrics;
  measurements: BodyMeasurementRecord[];
  workoutLogs: WorkoutProgressLog[];
  aiInsightsAvailable: false;
  source: 'mock' | 'api';
};

export type MemberProgressInitialData = {
  members: ProgressMemberSummary[];
  initialMemberId: string | null;
  initialRange: ProgressTimeRange;
  initialDetail: MemberProgressDetail | null;
  initialError: string | null;
  source: 'mock' | 'api';
};
