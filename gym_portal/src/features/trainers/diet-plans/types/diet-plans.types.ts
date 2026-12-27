// Diet plans a trainer writes for assigned members, aligned with SRS v2.0: plan details,
// optional duration, daily meal schedules with food items, portions, and optional nutrition
// targets (FR-TRN), status draft / active / archived (members only see active plans). AI diet
// generation is subject to package permissions and usage limits and stays separate from manual
// plan creation.

export type DietPlanStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export type DietMealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';

export type DietMeal = {
  id: string;
  /** Plan day, 1–7 ("Day 1"). */
  day: number;
  mealType: DietMealType;
  foodItems: string;
  portion: string;
  /** Optional trainer-entered nutritional info (never fabricated or auto-calculated). */
  calories: number | null;
  proteinGrams: number | null;
  carbsGrams: number | null;
  fatGrams: number | null;
  description: string | null;
};

export type DietPlan = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberInitials: string;
  title: string;
  goal: string;
  /** Optional duration in weeks. */
  durationWeeks: number | null;
  /** Optional trainer-entered daily calorie target (kcal). */
  dailyCalorieTarget: number | null;
  notes: string | null;
  status: DietPlanStatus;
  meals: DietMeal[];
  createdAt: string;
  updatedAt: string;
};

/** An assigned member a diet plan can be written for. */
export type DietPlanMemberOption = { id: string; fullName: string; initials: string };

/** What the create / edit form sends. New plans start as a draft or active, never archived. */
export type DietPlanInput = {
  memberId: string;
  title: string;
  goal: string;
  durationWeeks: number | null;
  dailyCalorieTarget: number | null;
  notes: string | null;
  meals: Omit<DietMeal, 'id'>[];
};

export type DietPlansData = {
  plans: DietPlan[];
  members: DietPlanMemberOption[];
  source: 'mock' | 'api';
};

export type DietTrainerContext = { trainerId: string; gymId: string | undefined };

export type DietPlanFieldErrors = Partial<
  Record<
    'memberId' | 'title' | 'goal' | 'durationWeeks' | 'dailyCalorieTarget' | 'notes' | 'meals',
    string
  >
> & {
  /** Per meal row (by index): what is wrong with it. */
  rows?: Record<number, string>;
};
