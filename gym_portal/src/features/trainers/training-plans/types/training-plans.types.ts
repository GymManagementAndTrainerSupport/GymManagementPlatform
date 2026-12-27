// Workout plans a trainer writes for assigned members, per SRS v2.0: a title, a goal and exercises
// (day, exercise, sets, reps, rest, notes) (FR-TRN-04), status draft / active / archived, members
// see only active plans (FR-TRN-06). AI-generated drafts are not plans until the trainer approves
// them (FR-AI-07, FR-AI-08), so they never appear here as drafts or active plans.

export type WorkoutPlanStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

/** Written by the trainer, or created when the trainer approved an AI draft (FR-AI-08). */
export type WorkoutPlanOrigin = 'TRAINER' | 'AI_APPROVED';

export type WorkoutExercise = {
  id: string;
  /** Plan day, 1–7 ("Day 1"). Calendar scheduling is a separate feature (FR-TRN-09). */
  day: number;
  exercise: string;
  sets: number;
  /** Repetitions as written by the trainer: "10", "8–12", "45 s". */
  reps: string;
  restSeconds: number | null;
  notes: string | null;
};

export type WorkoutPlan = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberInitials: string;
  title: string;
  goal: string;
  status: WorkoutPlanStatus;
  origin: WorkoutPlanOrigin;
  exercises: WorkoutExercise[];
  createdAt: string;
  updatedAt: string;
};

/** An assigned member a plan can be written for. */
export type PlanMemberOption = { id: string; fullName: string; initials: string };

/** What the create / edit form sends. New plans start as a draft or active, never archived. */
export type WorkoutPlanInput = {
  memberId: string;
  title: string;
  goal: string;
  exercises: Omit<WorkoutExercise, 'id'>[];
};

export type PendingPlanDraftLink = {
  id: string;
  kind: 'NEW_PLAN' | 'PLAN_CHANGE';
  title: string;
  memberId: string;
  memberName: string;
  targetPlanId: string | null;
};

export type TrainingPlansData = {
  plans: WorkoutPlan[];
  members: PlanMemberOption[];
  /** AI drafts waiting for this trainer's review (not plans yet). */
  pendingAiDrafts: number;
  pendingDraftLinks?: PendingPlanDraftLink[];
  source: 'mock' | 'api';
};

export type TrainerContext = { trainerId: string; gymId: string | undefined };

export type PlanFieldErrors = Partial<
  Record<'memberId' | 'title' | 'goal' | 'exercises', string>
> & {
  /** Per exercise row (by index): what is wrong with it. */
  rows?: Record<number, string>;
};
