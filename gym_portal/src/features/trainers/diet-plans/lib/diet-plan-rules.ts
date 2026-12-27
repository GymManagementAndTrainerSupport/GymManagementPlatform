import type {
  DietMealType,
  DietPlan,
  DietPlanFieldErrors,
  DietPlanInput,
  DietPlanStatus,
} from '../types/diet-plans.types';

// Diet plan rules shared by the form (instant feedback) and the service (the authority for
// sample data; the backend will be the authority once connected).

export const DIET_LIMITS = {
  title: 120,
  goal: 120,
  notes: 400,
  foodItems: 140,
  portion: 80,
  description: 250,
  meals: 80,
  durationWeeksMin: 1,
  durationWeeksMax: 52,
  dailyCaloriesMin: 800,
  dailyCaloriesMax: 10000,
  mealCaloriesMax: 5000,
  macroGramsMax: 1000,
};

export const MEAL_TYPE_ORDER: Record<DietMealType, number> = {
  BREAKFAST: 0,
  LUNCH: 1,
  DINNER: 2,
  SNACK: 3,
};

/** Which status changes the trainer can make. Archived plans stay as they are. */
export const DIET_STATUS_CHANGES: Record<DietPlanStatus, DietPlanStatus[]> = {
  DRAFT: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['ARCHIVED'],
  ARCHIVED: [],
};

export const canChangeDietStatus = (from: DietPlanStatus, to: DietPlanStatus) =>
  DIET_STATUS_CHANGES[from].includes(to);

export const isDietPlanEditable = (plan: Pick<DietPlan, 'status'>) => plan.status !== 'ARCHIVED';

function isValidOptionalInt(value: number | null, min: number, max: number) {
  return value === null || (Number.isInteger(value) && value >= min && value <= max);
}

export function validateDietPlanInput(input: DietPlanInput): DietPlanFieldErrors {
  const errors: DietPlanFieldErrors = {};
  if (!input.memberId) errors.memberId = 'Choose the member this diet plan is for.';

  const title = input.title.trim();
  if (!title) errors.title = 'Give the diet plan a title.';
  else if (title.length > DIET_LIMITS.title)
    errors.title = `Keep the title under ${DIET_LIMITS.title} characters.`;

  const goal = input.goal.trim();
  if (!goal) errors.goal = 'Describe the nutrition goal for this plan.';
  else if (goal.length > DIET_LIMITS.goal)
    errors.goal = `Keep the goal under ${DIET_LIMITS.goal} characters.`;

  if (
    !isValidOptionalInt(
      input.durationWeeks,
      DIET_LIMITS.durationWeeksMin,
      DIET_LIMITS.durationWeeksMax
    )
  ) {
    errors.durationWeeks = `Duration must be ${DIET_LIMITS.durationWeeksMin}–${DIET_LIMITS.durationWeeksMax} weeks.`;
  }

  if (
    !isValidOptionalInt(
      input.dailyCalorieTarget,
      DIET_LIMITS.dailyCaloriesMin,
      DIET_LIMITS.dailyCaloriesMax
    )
  ) {
    errors.dailyCalorieTarget = `Daily calorie target must be ${DIET_LIMITS.dailyCaloriesMin}–${DIET_LIMITS.dailyCaloriesMax} kcal.`;
  }

  if (input.notes && input.notes.trim().length > DIET_LIMITS.notes) {
    errors.notes = `Keep notes under ${DIET_LIMITS.notes} characters.`;
  }

  if (input.meals.length === 0) errors.meals = 'Add at least one meal to the schedule.';
  else if (input.meals.length > DIET_LIMITS.meals)
    errors.meals = `A diet plan can have up to ${DIET_LIMITS.meals} meals.`;

  const rows: Record<number, string> = {};
  input.meals.forEach((row, index) => {
    if (!Number.isInteger(row.day) || row.day < 1 || row.day > 7) {
      rows[index] = 'Choose a day from 1 to 7.';
    } else if (!['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'].includes(row.mealType)) {
      rows[index] = 'Select a valid meal slot.';
    } else if (!row.foodItems.trim()) {
      rows[index] = 'Enter the food items for this meal.';
    } else if (row.foodItems.trim().length > DIET_LIMITS.foodItems) {
      rows[index] = `Keep food items under ${DIET_LIMITS.foodItems} characters.`;
    } else if (!row.portion.trim()) {
      rows[index] = 'Enter portion or quantity information.';
    } else if (row.portion.trim().length > DIET_LIMITS.portion) {
      rows[index] = `Keep portion info under ${DIET_LIMITS.portion} characters.`;
    } else if (!isValidOptionalInt(row.calories, 0, DIET_LIMITS.mealCaloriesMax)) {
      rows[index] = `Calories must be 0–${DIET_LIMITS.mealCaloriesMax} kcal.`;
    } else if (
      !isValidOptionalInt(row.proteinGrams, 0, DIET_LIMITS.macroGramsMax) ||
      !isValidOptionalInt(row.carbsGrams, 0, DIET_LIMITS.macroGramsMax) ||
      !isValidOptionalInt(row.fatGrams, 0, DIET_LIMITS.macroGramsMax)
    ) {
      rows[index] = `Macronutrients must be 0–${DIET_LIMITS.macroGramsMax} g.`;
    } else if (row.description && row.description.trim().length > DIET_LIMITS.description) {
      rows[index] = `Keep meal description under ${DIET_LIMITS.description} characters.`;
    }
  });
  if (Object.keys(rows).length > 0) errors.rows = rows;

  return errors;
}

export const hasDietErrors = (errors: DietPlanFieldErrors) =>
  Object.keys(errors).some((key) => key !== 'rows') || Object.keys(errors.rows ?? {}).length > 0;

/** Trimmed and tidy, sorted by day then meal slot (keeping trainer order within a slot). */
export function normalizeDietPlanInput(input: DietPlanInput): DietPlanInput {
  return {
    memberId: input.memberId,
    title: input.title.trim(),
    goal: input.goal.trim(),
    durationWeeks: input.durationWeeks,
    dailyCalorieTarget: input.dailyCalorieTarget,
    notes: input.notes?.trim() ? input.notes.trim() : null,
    meals: input.meals
      .map((row, index) => ({ row, index }))
      .sort(
        (a, b) =>
          a.row.day - b.row.day ||
          MEAL_TYPE_ORDER[a.row.mealType] - MEAL_TYPE_ORDER[b.row.mealType] ||
          a.index - b.index
      )
      .map(({ row }) => ({
        day: row.day,
        mealType: row.mealType,
        foodItems: row.foodItems.trim(),
        portion: row.portion.trim(),
        calories: row.calories,
        proteinGrams: row.proteinGrams,
        carbsGrams: row.carbsGrams,
        fatGrams: row.fatGrams,
        description: row.description?.trim() ? row.description.trim() : null,
      })),
  };
}

export const dietScheduleDays = (plan: { meals: { day: number }[] }) =>
  new Set(plan.meals.map((row) => row.day)).size;

/** Meals grouped by plan day, in day order. */
export function mealsByDay<T extends { day: number }>(rows: T[]): [number, T[]][] {
  const days = new Map<number, T[]>();
  for (const row of rows) days.set(row.day, [...(days.get(row.day) ?? []), row]);
  return [...days.entries()].sort((a, b) => a[0] - b[0]);
}
