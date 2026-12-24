// ⚠️ DEVELOPMENT SAMPLE DATA — fictional diet plans for the demo trainer's assigned members.
// Used only through the diet plans service when mock data is enabled. Kept in memory on
// globalThis so creating, editing and archiving survive hot reloads (not server restarts). One plan
// belongs to another trainer on purpose: the service must never show it.
import type { DietMeal, DietMealType, DietPlan } from '../types/diet-plans.types';

type Store = { plans: DietPlan[]; seq: number };

type MealSeed = [
  day: number,
  mealType: DietMealType,
  foodItems: string,
  portion: string,
  calories: number | null,
  proteinGrams: number | null,
  carbsGrams: number | null,
  fatGrams: number | null,
  description?: string,
];

const meals = (planId: string, rows: MealSeed[]): DietMeal[] =>
  rows.map(
    (
      [day, mealType, foodItems, portion, calories, proteinGrams, carbsGrams, fatGrams, desc],
      index
    ) => ({
      id: `${planId}-meal-${index + 1}`,
      day,
      mealType,
      foodItems,
      portion,
      calories,
      proteinGrams,
      carbsGrams,
      fatGrams,
      description: desc ?? null,
    })
  );

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function seed(trainerId: string, gymId: string): DietPlan[] {
  const plan = (
    id: string,
    memberId: string,
    memberName: string,
    title: string,
    goal: string,
    status: DietPlan['status'],
    durationWeeks: number | null,
    dailyCalorieTarget: number | null,
    createdDaysAgo: number,
    rows: MealSeed[],
    notes: string | null = null,
    owner = trainerId
  ): DietPlan => ({
    id,
    trainerId: owner,
    gymId,
    memberId,
    memberName,
    memberInitials: memberName
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    title,
    goal,
    durationWeeks,
    dailyCalorieTarget,
    notes,
    status,
    meals: meals(id, rows),
    createdAt: daysAgo(createdDaysAgo),
    updatedAt: daysAgo(Math.max(0, createdDaysAgo - 2)),
  });

  return [
    plan(
      'dp-401',
      'mem-101',
      'Selamawit Bekele',
      'High-Protein Strength Support',
      'Support strength progression',
      'ACTIVE',
      8,
      2150,
      28,
      [
        [
          1,
          'BREAKFAST',
          'Oatmeal with eggs and sliced banana',
          '1 cup oats, 3 whole eggs, 1 medium banana',
          560,
          28,
          68,
          18,
          'Eat 90 minutes before morning lifting sessions.',
        ],
        [
          1,
          'LUNCH',
          'Grilled chicken breast, brown rice and greens',
          '180 g chicken, 1.5 cups rice, 1 cup steamed broccoli',
          680,
          54,
          72,
          14,
        ],
        [
          1,
          'DINNER',
          'Lean beef stew with roasted sweet potato',
          '170 g lean beef, 200 g sweet potato, mixed salad',
          620,
          44,
          58,
          20,
        ],
        [
          1,
          'SNACK',
          'Plain yogurt with mixed nuts',
          '200 g yogurt, 20 g almonds',
          280,
          14,
          14,
          16,
        ],
        [
          2,
          'BREAKFAST',
          'Scrambled eggs with whole-grain toast and avocado',
          '3 eggs, 2 slices toast, 1/2 avocado',
          540,
          25,
          42,
          26,
        ],
        [
          2,
          'LUNCH',
          'Spiced lentils with grilled tilapia and salad',
          '1 cup lentils, 180 g tilapia fillet, mixed greens',
          640,
          48,
          62,
          16,
        ],
      ],
      'Prioritize 2.5 L of water daily and keep protein consistent across training and rest days.'
    ),
    plan(
      'dp-402',
      'mem-102',
      'Dawit Tesfaye',
      'Lean Hypertrophy Surplus',
      'Gain lean muscle mass',
      'ACTIVE',
      12,
      2750,
      19,
      [
        [
          1,
          'BREAKFAST',
          'Egg white & whole egg scramble with oats',
          '2 whole eggs + 3 whites, 1 cup oats, berries',
          640,
          40,
          74,
          16,
        ],
        [
          1,
          'LUNCH',
          'Roasted chicken thighs, quinoa and chickpeas',
          '200 g chicken, 1.5 cups quinoa, 1/2 cup chickpeas',
          790,
          56,
          82,
          22,
        ],
        [
          1,
          'DINNER',
          'Grilled salmon, jasmine rice and green beans',
          '180 g salmon, 1.5 cups rice, 1 cup green beans',
          760,
          46,
          78,
          24,
        ],
        [
          1,
          'SNACK',
          'Peanut butter banana smoothie',
          '1 banana, 2 tbsp peanut butter, 300 ml milk',
          490,
          18,
          52,
          22,
        ],
      ],
      'Add post-workout carbohydrates on heavy upper/lower days.'
    ),
    plan(
      'dp-403',
      'mem-103',
      'Hanna Girma',
      'Endurance Fueling Routine',
      'Sustain conditioning energy',
      'ACTIVE',
      6,
      2050,
      36,
      [
        [
          1,
          'BREAKFAST',
          'Whole-grain porridge with honey and chia seeds',
          '1 cup porridge, 1 tbsp chia, 1 tsp honey',
          440,
          14,
          68,
          11,
        ],
        [
          1,
          'LUNCH',
          'Baked tilapia with roasted potatoes and carrots',
          '180 g fish, 220 g potatoes, 1 cup carrots',
          610,
          42,
          64,
          15,
        ],
        [
          1,
          'DINNER',
          'Red lentil and vegetable bowl with brown rice',
          '1.5 cups cooked lentils, 1 cup rice',
          590,
          26,
          92,
          9,
        ],
      ]
    ),
    plan(
      'dp-404',
      'mem-104',
      'Biniyam Tadesse',
      'Balanced Beginner Foundation',
      'Build consistent meal habits',
      'DRAFT',
      4,
      null,
      3,
      [
        [
          1,
          'BREAKFAST',
          'Boiled eggs, fruit and whole-wheat bread',
          '2 eggs, 1 apple, 2 slices bread',
          null,
          null,
          null,
          null,
          'Simple morning routine to build meal consistency.',
        ],
        [
          1,
          'LUNCH',
          'Grilled chicken salad with olive oil dressing',
          '150 g chicken, large mixed salad, 1 tbsp olive oil',
          null,
          null,
          null,
          null,
        ],
      ],
      'Initial draft focused on portion habits before setting calorie targets.'
    ),
    plan(
      'dp-405',
      'mem-105',
      'Ruth Alemayehu',
      'Anti-Inflammatory Recovery Menu',
      'Support mobility & recovery',
      'ACTIVE',
      6,
      1950,
      24,
      [
        [
          1,
          'BREAKFAST',
          'Greek yogurt bowl with flaxseed and berries',
          '220 g yogurt, 1 tbsp flaxseed, 1 cup berries',
          390,
          24,
          36,
          14,
        ],
        [
          1,
          'LUNCH',
          'Herb grilled chicken, quinoa and steamed greens',
          '160 g chicken, 1 cup quinoa, 1.5 cups greens',
          570,
          44,
          54,
          16,
        ],
        [
          1,
          'DINNER',
          'Baked mackerel with roasted zucchini and rice',
          '170 g fish, 1 cup zucchini, 1 cup rice',
          620,
          38,
          52,
          24,
        ],
      ]
    ),
    plan(
      'dp-406',
      'mem-106',
      'Natnael Kebede',
      'Compound Strength Fuel',
      'Build strength',
      'ACTIVE',
      10,
      2800,
      48,
      [
        [
          1,
          'BREAKFAST',
          'Four-egg omelette with roasted potatoes',
          '4 eggs, 250 g potatoes, spinach',
          690,
          34,
          56,
          32,
        ],
        [
          1,
          'LUNCH',
          'Steak strips, brown rice and black beans',
          '200 g lean steak, 1.5 cups rice, 1/2 cup beans',
          820,
          58,
          78,
          24,
        ],
        [
          1,
          'DINNER',
          'Roast chicken breast and sweet potato mash',
          '200 g chicken, 250 g sweet potato',
          710,
          54,
          74,
          14,
        ],
      ]
    ),
    plan(
      'dp-407',
      'mem-106',
      'Natnael Kebede',
      'Introductory Strength Diet',
      'Build strength',
      'ARCHIVED',
      4,
      2500,
      140,
      [
        [
          1,
          'BREAKFAST',
          'Oats with milk and boiled eggs',
          '1 cup oats, 250 ml milk, 2 eggs',
          540,
          26,
          62,
          18,
        ],
        [
          1,
          'LUNCH',
          'Chicken breast and pasta with tomato sauce',
          '180 g chicken, 2 cups cooked pasta',
          690,
          48,
          84,
          12,
        ],
      ]
    ),
    plan(
      'dp-408',
      'mem-107',
      'Liya Hailu',
      'Moderate Calorie Deficit',
      'Lose weight sustainably',
      'ACTIVE',
      8,
      1700,
      11,
      [
        [
          1,
          'BREAKFAST',
          'Vegetable omelette with one slice toast',
          '2 eggs + 2 egg whites, tomatoes, spinach, 1 toast',
          360,
          26,
          24,
          15,
        ],
        [
          1,
          'LUNCH',
          'Grilled chicken wrap with mixed greens',
          '150 g chicken, whole-wheat wrap, cucumber, lettuce',
          490,
          40,
          44,
          14,
        ],
        [
          1,
          'DINNER',
          'White fish with steamed vegetables and lentil soup',
          '170 g fish, 1 cup vegetables, 1 cup lentil soup',
          520,
          42,
          48,
          12,
        ],
        [
          1,
          'SNACK',
          'Sliced apple with cottage cheese',
          '1 medium apple, 120 g cottage cheese',
          210,
          15,
          24,
          5,
        ],
      ],
      'Keep meals high in protein and vegetables to support fullness.'
    ),
    plan(
      'dp-409',
      'mem-108',
      'Ermias Desta',
      'Desk-Worker Lean Maintenance',
      'Maintain energy & posture goals',
      'DRAFT',
      6,
      2200,
      5,
      [
        [
          1,
          'BREAKFAST',
          'Greek yogurt, oats and walnuts',
          '200 g yogurt, 1/2 cup oats, 15 g walnuts',
          430,
          22,
          44,
          17,
        ],
        [
          1,
          'LUNCH',
          'Chicken breast rice bowl with roasted peppers',
          '170 g chicken, 1 cup rice, 1 cup peppers',
          580,
          44,
          62,
          13,
        ],
      ]
    ),
    plan(
      'dp-410',
      'mem-107',
      'Liya Hailu',
      'Travel Week Meal Outline',
      'Maintain nutrition while traveling',
      'DRAFT',
      null,
      1800,
      1,
      [
        [
          1,
          'BREAKFAST',
          'Boiled eggs, yogurt and fresh fruit',
          '2 eggs, 150 g yogurt, 1 fruit serving',
          390,
          22,
          32,
          16,
          'Flexible option for hotel breakfasts.',
        ],
      ]
    ),
    plan(
      'dp-411',
      'mem-102',
      'Dawit Tesfaye',
      'Spring Cutting Phase',
      'Reduce body fat',
      'ARCHIVED',
      6,
      2100,
      175,
      [
        [
          1,
          'BREAKFAST',
          'Egg scramble with spinach and berries',
          '3 eggs, 1 cup spinach, 1/2 cup berries',
          380,
          24,
          18,
          22,
        ],
      ]
    ),
    plan(
      'dp-901',
      'mem-901',
      'Sample Other Trainer Client',
      'Hidden Other Trainer Diet',
      'Hidden',
      'ACTIVE',
      4,
      2000,
      10,
      [[1, 'BREAKFAST', 'Hidden meal', '1 serving', 400, 20, 40, 15]],
      null,
      'demo-user-other-trainer'
    ),
  ];
}

/** The in-memory sample store for one trainer and gym (seeded on first use). */
export function mockDietPlanStore(trainerId: string, gymId: string): Store {
  const all = ((globalThis as { __mockDietPlans?: Map<string, Store> }).__mockDietPlans ??=
    new Map());
  const key = `${trainerId}:${gymId}`;
  let store = all.get(key);
  if (!store) {
    store = { plans: seed(trainerId, gymId), seq: 500 };
    all.set(key, store);
  }
  return store;
}
