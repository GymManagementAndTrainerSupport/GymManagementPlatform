// ⚠️ DEVELOPMENT SAMPLE DATA — member fitness profiles, dietary notes, AI usage, and a
// rule-based stand-in for the backend AI service. No external AI API is called: `sampleGenerateDiet`
// builds a structured draft from the member's profile and trainer preferences so the generate,
// review, edit, and save workflow can be demonstrated end to end until the backend is built.
import { SAMPLE_PROFILES, SAMPLE_USAGE } from '../../training-plans/mocks/ai-generator.mock';
import type { FitnessProfile } from '../../training-plans/types/ai-generator.types';
import type { DietGenerationPreferences } from '../types/ai-diet-generator.types';
import type { DietMeal, DietMealType } from '../types/diet-plans.types';

const EMPTY_PROFILE: FitnessProfile = {
  goal: null,
  experienceLevel: null,
  availableDays: null,
  minutesPerSession: null,
  limitations: [],
  updatedAt: null,
};

/** Sample dietary preferences / restrictions recorded per demo member. */
export const SAMPLE_DIETARY_PREFERENCES: Record<string, string[]> = {
  'mem-101': ['Prefers high-protein whole foods', 'Enjoys Ethiopian staples (teff injera, lentils)'],
  'mem-102': ['Lactose-sensitive: avoid cow milk'],
  'mem-103': ['Prefers lighter pre-cardio meals', 'No shellfish'],
  'mem-104': [],
  'mem-105': ['Whole foods focused', 'Limit added sugars'],
  'mem-106': ['Four meals per day preferred'],
  'mem-107': ['Pescatarian-leaning on weekdays'],
  'mem-108': ['Simple 15-minute weekday meal prep'],
};

export function getSampleDietMemberProfile(memberId: string): FitnessProfile {
  return structuredClone(SAMPLE_PROFILES[memberId] ?? EMPTY_PROFILE);
}

export function getSampleDietaryPreferences(memberId: string): string[] {
  return [...(SAMPLE_DIETARY_PREFERENCES[memberId] ?? [])];
}

export function getSampleDietAiUsage(): { used: number; limit: number } {
  return { ...SAMPLE_USAGE };
}

type MealTemplate = {
  mealType: DietMealType;
  foodItems: string;
  portion: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  tags: string[];
  description?: string;
};

const MEAL_TEMPLATES: MealTemplate[] = [
  {
    mealType: 'BREAKFAST',
    foodItems: 'Rolled oats with scrambled eggs and banana',
    portion: '1 cup oats, 3 whole eggs, 1 medium banana',
    calories: 540,
    proteinGrams: 28,
    carbsGrams: 64,
    fatGrams: 18,
    tags: ['eggs', 'oats', 'high-protein'],
    description: 'Balanced protein and slow carbs to start the day.',
  },
  {
    mealType: 'BREAKFAST',
    foodItems: 'Chickpea & spiced lentil breakfast bowl with avocado',
    portion: '1.5 cups cooked lentils/chickpeas, 1/2 avocado, herbs',
    calories: 470,
    proteinGrams: 22,
    carbsGrams: 58,
    fatGrams: 16,
    tags: ['plant-based', 'vegan', 'vegetarian', 'dairy-free', 'egg-free'],
    description: 'Dairy-free and egg-free plant protein breakfast.',
  },
  {
    mealType: 'BREAKFAST',
    foodItems: 'Egg-white & spinach scramble with whole-grain toast',
    portion: '2 whole eggs, 3 whites, 1 cup spinach, 2 slices toast',
    calories: 390,
    proteinGrams: 30,
    carbsGrams: 34,
    fatGrams: 14,
    tags: ['eggs', 'dairy-free', 'lean'],
  },
  {
    mealType: 'LUNCH',
    foodItems: 'Grilled chicken breast with brown rice and steamed greens',
    portion: '180 g chicken, 1.5 cups brown rice, 1 cup broccoli',
    calories: 650,
    proteinGrams: 52,
    carbsGrams: 68,
    fatGrams: 14,
    tags: ['poultry', 'dairy-free', 'high-protein'],
  },
  {
    mealType: 'LUNCH',
    foodItems: 'Grilled tilapia fillet with roasted potatoes and salad',
    portion: '180 g tilapia, 220 g potatoes, mixed greens & olive oil',
    calories: 580,
    proteinGrams: 44,
    carbsGrams: 56,
    fatGrams: 16,
    tags: ['fish', 'pescatarian', 'dairy-free'],
  },
  {
    mealType: 'LUNCH',
    foodItems: 'Red lentil stew (misir) with quinoa and roasted vegetables',
    portion: '1.5 cups lentils, 1 cup quinoa, 1 cup mixed vegetables',
    calories: 540,
    proteinGrams: 24,
    carbsGrams: 82,
    fatGrams: 10,
    tags: ['plant-based', 'vegan', 'vegetarian', 'dairy-free'],
  },
  {
    mealType: 'DINNER',
    foodItems: 'Lean beef strips with teff injera and mixed greens',
    portion: '170 g lean beef, 1 piece injera, 1 cup salad',
    calories: 610,
    proteinGrams: 45,
    carbsGrams: 54,
    fatGrams: 20,
    tags: ['beef', 'dairy-free', 'high-protein'],
  },
  {
    mealType: 'DINNER',
    foodItems: 'Baked salmon with sweet potato and green beans',
    portion: '170 g salmon, 200 g sweet potato, 1 cup green beans',
    calories: 630,
    proteinGrams: 42,
    carbsGrams: 52,
    fatGrams: 24,
    tags: ['fish', 'pescatarian', 'dairy-free'],
  },
  {
    mealType: 'DINNER',
    foodItems: 'Tofu & black bean skillet with roasted zucchini and rice',
    portion: '200 g firm tofu, 1/2 cup black beans, 1 cup rice',
    calories: 560,
    proteinGrams: 30,
    carbsGrams: 64,
    fatGrams: 18,
    tags: ['plant-based', 'vegan', 'vegetarian', 'dairy-free'],
  },
  {
    mealType: 'SNACK',
    foodItems: 'Roasted chickpeas with sliced apple',
    portion: '1/2 cup roasted chickpeas, 1 medium apple',
    calories: 240,
    proteinGrams: 9,
    carbsGrams: 38,
    fatGrams: 5,
    tags: ['plant-based', 'vegan', 'vegetarian', 'dairy-free', 'nut-free'],
  },
  {
    mealType: 'SNACK',
    foodItems: 'Plain Greek yogurt with berries and almonds',
    portion: '200 g yogurt, 1/2 cup berries, 15 g almonds',
    calories: 280,
    proteinGrams: 20,
    carbsGrams: 20,
    fatGrams: 12,
    tags: ['dairy', 'high-protein'],
  },
  {
    mealType: 'SNACK',
    foodItems: 'Boiled eggs with carrot sticks and hummus',
    portion: '2 boiled eggs, 1 cup carrots, 2 tbsp hummus',
    calories: 260,
    proteinGrams: 16,
    carbsGrams: 18,
    fatGrams: 14,
    tags: ['eggs', 'dairy-free', 'nut-free'],
  },
];

function isAllowed(template: MealTemplate, restrictionsText: string): boolean {
  const lower = restrictionsText.toLowerCase();
  if (/vegan/.test(lower) && !template.tags.includes('vegan')) return false;
  if (/vegetarian/.test(lower) && !template.tags.includes('vegetarian')) return false;
  if (
    /pescatarian/.test(lower) &&
    (template.tags.includes('poultry') || template.tags.includes('beef'))
  )
    return false;
  if (/dairy|lactose|milk/.test(lower) && template.tags.includes('dairy')) return false;
  if (
    /nut|almond|peanut/.test(lower) &&
    !template.tags.includes('nut-free') &&
    /almond|nut/.test(template.foodItems.toLowerCase())
  )
    return false;
  if (/beef|red meat/.test(lower) && template.tags.includes('beef')) return false;
  if (/fish|seafood/.test(lower) && template.tags.includes('fish')) return false;
  return true;
}

const SLOTS_BY_COUNT: Record<number, DietMealType[]> = {
  1: ['LUNCH'],
  2: ['BREAKFAST', 'DINNER'],
  3: ['BREAKFAST', 'LUNCH', 'DINNER'],
  4: ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'],
  5: ['BREAKFAST', 'SNACK', 'LUNCH', 'SNACK', 'DINNER'],
  6: ['BREAKFAST', 'SNACK', 'LUNCH', 'SNACK', 'DINNER', 'SNACK'],
};

/**
 * Rule-based demo generator: produces a structured 3-day sample diet plan draft respecting the
 * member's recorded dietary notes and trainer preferences.
 */
export function sampleGenerateDiet(
  profile: FitnessProfile,
  memberDietaryNotes: string[],
  preferences: DietGenerationPreferences
) {
  const combinedRestrictions = [
    ...memberDietaryNotes,
    preferences.dietaryPreferences,
    preferences.additionalInstructions,
  ].join(' ');

  const pool = MEAL_TEMPLATES.filter((t) => isAllowed(t, combinedRestrictions));
  const activePool =
    pool.length > 0 ? pool : MEAL_TEMPLATES.filter((t) => t.tags.includes('plant-based'));

  const slotList =
    SLOTS_BY_COUNT[Math.min(6, Math.max(1, preferences.mealsPerDay))] ?? SLOTS_BY_COUNT[3];

  const goalText = preferences.goal.trim() || profile.goal || 'Balanced nutrition';
  const goalLower = goalText.toLowerCase();
  const scale = /muscle|gain|surplus|strength/.test(goalLower)
    ? 1.1
    : /lose|fat|cut|deficit|weight/.test(goalLower)
      ? 0.85
      : 1;

  const meals: Omit<DietMeal, 'id'>[] = [];
  const sampleDays = 3;

  for (let day = 1; day <= sampleDays; day++) {
    slotList.forEach((slot, slotIdx) => {
      const candidates = activePool.filter((t) => t.mealType === slot);
      const list = candidates.length > 0 ? candidates : activePool;
      const picked = list[(day + slotIdx) % list.length];
      meals.push({
        day,
        mealType: slot,
        foodItems: picked.foodItems,
        portion: picked.portion,
        calories: Math.round((picked.calories * scale) / 10) * 10,
        proteinGrams: Math.round(picked.proteinGrams * scale),
        carbsGrams: Math.round(picked.carbsGrams * scale),
        fatGrams: Math.round(picked.fatGrams * scale),
        description: picked.description ?? null,
      });
    });
  }

  const dailyTotal =
    Math.round(
      meals
        .filter((m) => m.day === 1)
        .reduce((sum, m) => sum + (m.calories ?? 0), 0) / 10
    ) * 10;

  const reasons = [
    `${preferences.mealsPerDay} daily meals across a 3-day sample cycle`,
    `portions scaled for "${goalText}"`,
    preferences.dietaryPreferences.trim()
      ? `preferences applied: ${preferences.dietaryPreferences.trim()}`
      : null,
    memberDietaryNotes.length > 0
      ? `member notes considered (${memberDietaryNotes.join('; ')})`
      : null,
    preferences.additionalInstructions.trim()
      ? `trainer guidance: ${preferences.additionalInstructions.trim()}`
      : null,
  ].filter(Boolean);

  return {
    title: `${goalText} · ${preferences.mealsPerDay}-Meal AI Draft`,
    goal: goalText,
    durationWeeks: preferences.durationWeeks,
    dailyCalorieTarget: dailyTotal >= 800 ? dailyTotal : null,
    notes: preferences.additionalInstructions.trim() || null,
    rationale: `Drafted with ${reasons.join('; ')}.`,
    meals,
  };
}
