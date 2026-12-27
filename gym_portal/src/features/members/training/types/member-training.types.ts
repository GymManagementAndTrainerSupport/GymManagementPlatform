// Domain types for Member Portal – My Training page, aligned with SRS v2.0
// (FR-TRN-04..10, FR-PRG-03, FR-PRG-10).

export type MemberWorkoutPlanStatus = 'ACTIVE' | 'ARCHIVED';

export type MemberSessionStatus = 'COMPLETED' | 'TODAY' | 'UPCOMING' | 'MISSED';

export type MemberActiveWorkoutPlan = {
  id: string;
  memberId: string;
  gymId: string;
  trainerId: string;
  trainerName: string;
  title: string;
  goal: string;
  description: string;
  status: MemberWorkoutPlanStatus;
  durationWeeks: number;
  startDate: string;
  endDate: string;
  trainingDaysPerWeek: number;
  trainingDayLabels: string[];
};

export type MemberTrainingExercise = {
  id: string;
  planId: string;
  dayNumber: number;
  name: string;
  targetSets: number;
  /** Repetitions or hold duration prescribed by trainer ("8–10", "45 s"). */
  targetReps: string;
  targetWeightKg: number | null;
  targetDurationLabel: string | null;
  restSeconds: number | null;
  instructions: string | null;
  mediaUrl: string | null;
  mediaType: 'image' | 'video' | null;
};

export type MemberScheduledWorkoutSession = {
  id: string;
  planId: string;
  memberId: string;
  gymId: string;
  dayNumber: number;
  dayTitle: string;
  focusSummary: string;
  /** ISO date YYYY-MM-DD */
  scheduledDate: string;
  startTime: string | null;
  status: MemberSessionStatus;
  exercises: MemberTrainingExercise[];
  logId: string | null;
};

export type LoggedExerciseEntry = {
  exerciseId: string;
  exerciseName: string;
  completed: boolean;
  actualSets: number;
  actualReps: string;
  actualWeightKg: number | null;
};

export type MemberWorkoutLogRecord = {
  id: string;
  planId: string;
  scheduledSessionId: string;
  memberId: string;
  gymId: string;
  dayNumber: number;
  date: string;
  completedAt: string;
  completionState: 'COMPLETED' | 'PARTIAL';
  exercises: LoggedExerciseEntry[];
  note: string | null;
};

export type MemberTrainingPageData = {
  generatedAt: string;
  todayDate: string;
  source: 'mock' | 'api';
  activePlan: MemberActiveWorkoutPlan | null;
  sessions: MemberScheduledWorkoutSession[];
  workoutLogs: MemberWorkoutLogRecord[];
};

export type CompleteWorkoutInput = {
  scheduledSessionId: string;
  exercises: LoggedExerciseEntry[];
  note?: string;
};

export type CompleteWorkoutResult =
  | {
      ok: true;
      log: MemberWorkoutLogRecord;
      updatedSession: MemberScheduledWorkoutSession;
    }
  | {
      ok: false;
      code: 'DUPLICATE_SUBMISSION' | 'SESSION_NOT_FOUND' | 'NO_EXERCISES_COMPLETED' | 'UNAVAILABLE';
      message: string;
    };
