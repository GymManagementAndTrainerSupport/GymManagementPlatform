import type {
  PlanFieldErrors,
  WorkoutPlan,
  WorkoutPlanInput,
  WorkoutPlanStatus,
} from '../types/training-plans.types';

// Plan rules shared by the form (instant feedback) and the service (the authority for mock data;
// the backend will be the authority once connected).

export const LIMITS = { title: 120, goal: 120, exercise: 80, reps: 30, notes: 200, exercises: 60 };

/** Which status changes the trainer can make. Archived plans are kept as they are. */
export const STATUS_CHANGES: Record<WorkoutPlanStatus, WorkoutPlanStatus[]> = {
  DRAFT: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['ARCHIVED'],
  ARCHIVED: [],
};

export const canChangeStatus = (from: WorkoutPlanStatus, to: WorkoutPlanStatus) =>
  STATUS_CHANGES[from].includes(to);

export const isEditable = (plan: Pick<WorkoutPlan, 'status'>) => plan.status !== 'ARCHIVED';

export function validatePlanInput(input: WorkoutPlanInput): PlanFieldErrors {
  const errors: PlanFieldErrors = {};
  if (!input.memberId) errors.memberId = 'Choose the member this plan is for.';
  const title = input.title.trim();
  if (!title) errors.title = 'Give the plan a title.';
  else if (title.length > LIMITS.title)
    errors.title = `Keep the title under ${LIMITS.title} characters.`;
  const goal = input.goal.trim();
  if (!goal) errors.goal = 'Describe the goal of the plan.';
  else if (goal.length > LIMITS.goal)
    errors.goal = `Keep the goal under ${LIMITS.goal} characters.`;
  if (input.exercises.length === 0) errors.exercises = 'Add at least one exercise.';
  else if (input.exercises.length > LIMITS.exercises)
    errors.exercises = `A plan can have up to ${LIMITS.exercises} exercises.`;

  const rows: Record<number, string> = {};
  input.exercises.forEach((row, index) => {
    if (!Number.isInteger(row.day) || row.day < 1 || row.day > 7)
      rows[index] = 'Choose a day from 1 to 7.';
    else if (!row.exercise.trim()) rows[index] = 'Name the exercise.';
    else if (row.exercise.trim().length > LIMITS.exercise)
      rows[index] = 'The exercise name is too long.';
    else if (!Number.isInteger(row.sets) || row.sets < 1 || row.sets > 20)
      rows[index] = 'Sets must be 1–20.';
    else if (!row.reps.trim()) rows[index] = 'Enter the reps (for example 10 or 8–12).';
    else if (row.reps.trim().length > LIMITS.reps) rows[index] = 'Reps are too long.';
    else if (
      row.restSeconds !== null &&
      (!Number.isInteger(row.restSeconds) || row.restSeconds < 0 || row.restSeconds > 900)
    )
      rows[index] = 'Rest must be 0–900 seconds.';
    else if (row.notes && row.notes.length > LIMITS.notes) rows[index] = 'Notes are too long.';
  });
  if (Object.keys(rows).length > 0) errors.rows = rows;
  return errors;
}

export const hasErrors = (errors: PlanFieldErrors) =>
  Object.keys(errors).some((key) => key !== 'rows') || Object.keys(errors.rows ?? {}).length > 0;

/** Trimmed and tidy, sorted by day (keeping the trainer's order within a day). */
export function normalizePlanInput(input: WorkoutPlanInput): WorkoutPlanInput {
  return {
    memberId: input.memberId,
    title: input.title.trim(),
    goal: input.goal.trim(),
    exercises: input.exercises
      .map((row, index) => ({ row, index }))
      .sort((a, b) => a.row.day - b.row.day || a.index - b.index)
      .map(({ row }) => ({
        day: row.day,
        exercise: row.exercise.trim(),
        sets: row.sets,
        reps: row.reps.trim(),
        restSeconds: row.restSeconds,
        notes: row.notes?.trim() ? row.notes.trim() : null,
      })),
  };
}

export const trainingDays = (plan: Pick<WorkoutPlan, 'exercises'>) =>
  new Set(plan.exercises.map((row) => row.day)).size;

/** Exercises grouped by plan day, in day order. */
export function exercisesByDay<T extends { day: number }>(rows: T[]): [number, T[]][] {
  const days = new Map<number, T[]>();
  for (const row of rows) days.set(row.day, [...(days.get(row.day) ?? []), row]);
  return [...days.entries()].sort((a, b) => a[0] - b[0]);
}
