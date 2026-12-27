import type { DietMeal, DietMealType, DietPlanStatus } from '../types/diet-plans.types';

export const DIET_PLAN_STATUS_LABELS: Record<DietPlanStatus, string> = {
  ACTIVE: 'Active',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
};

export const DIET_MEAL_TYPE_LABELS: Record<DietMealType, string> = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  SNACK: 'Snack',
};

const DOTS: Record<DietPlanStatus, string> = {
  ACTIVE: 'bg-brand-400',
  DRAFT: 'bg-amber-300',
  ARCHIVED: 'bg-white/35',
};

export function DietPlanStatusBadge({ status }: { status: DietPlanStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-white/85">
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${DOTS[status]}`} />
      {DIET_PLAN_STATUS_LABELS[status]}
    </span>
  );
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export const formatDietPlanDate = (iso: string) => dateFormat.format(new Date(iso));

export const formatDurationWeeks = (weeks: number | null) =>
  weeks === null ? '—' : `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;

export function formatMealNutrition(
  meal: Pick<DietMeal, 'calories' | 'proteinGrams' | 'carbsGrams' | 'fatGrams'>
): string {
  const parts: string[] = [];
  if (meal.calories !== null) parts.push(`${meal.calories} kcal`);
  const macros: string[] = [];
  if (meal.proteinGrams !== null) macros.push(`P ${meal.proteinGrams}g`);
  if (meal.carbsGrams !== null) macros.push(`C ${meal.carbsGrams}g`);
  if (meal.fatGrams !== null) macros.push(`F ${meal.fatGrams}g`);
  if (macros.length > 0) parts.push(macros.join(' · '));
  return parts.length > 0 ? parts.join(' · ') : '—';
}

export const primaryButton =
  'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
