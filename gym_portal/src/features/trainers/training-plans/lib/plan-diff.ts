import type { ExerciseChange } from '../types/ai-drafts.types';
import type { WorkoutExercise } from '../types/training-plans.types';

// Compares a proposed plan with the current one: the same exercise on the same day is matched by
// name (case-insensitive); everything else is added or removed.

const keyOf = (row: WorkoutExercise) => `${row.day}:${row.exercise.trim().toLowerCase()}`;
const sameDose = (a: WorkoutExercise, b: WorkoutExercise) =>
  a.sets === b.sets &&
  a.reps.trim() === b.reps.trim() &&
  a.restSeconds === b.restSeconds &&
  (a.notes ?? '') === (b.notes ?? '');

export function diffExercises(
  current: WorkoutExercise[],
  proposed: WorkoutExercise[]
): ExerciseChange[] {
  const before = new Map(current.map((row) => [keyOf(row), row]));
  const changes: ExerciseChange[] = proposed.map((row) => {
    const match = before.get(keyOf(row));
    if (!match) return { type: 'added', proposed: row };
    before.delete(keyOf(row));
    return sameDose(match, row)
      ? { type: 'same', proposed: row }
      : { type: 'changed', current: match, proposed: row };
  });
  for (const row of before.values()) changes.push({ type: 'removed', current: row });
  const dayOf = (c: ExerciseChange) => (c.type === 'removed' ? c.current.day : c.proposed.day);
  return changes.sort((a, b) => dayOf(a) - dayOf(b));
}

export const countChanges = (changes: ExerciseChange[]) => ({
  added: changes.filter((c) => c.type === 'added').length,
  removed: changes.filter((c) => c.type === 'removed').length,
  changed: changes.filter((c) => c.type === 'changed').length,
});
