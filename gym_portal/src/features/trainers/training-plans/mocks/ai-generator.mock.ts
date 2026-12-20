// ⚠️ DEVELOPMENT SAMPLE DATA — fitness profiles, branch equipment, AI usage, and a rule-based
// stand-in for the LLM. No AI is called: `sampleGenerate` builds a plausible structured draft from
// the same inputs the real backend would send, so the page's flow can be tried end to end.
import type {
  BranchEquipment,
  EquipmentCategory,
  FitnessProfile,
  TrainerConstraints,
} from '../types/ai-generator.types';
import type { WorkoutExercise } from '../types/training-plans.types';

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** Fitness profiles of the demo trainer's members. Biniyam hasn't filled his in yet. */
export const SAMPLE_PROFILES: Record<string, FitnessProfile> = {
  'mem-101': {
    goal: 'Build strength',
    experienceLevel: 'INTERMEDIATE',
    availableDays: 4,
    minutesPerSession: 60,
    limitations: [],
    updatedAt: daysAgo(20),
  },
  'mem-102': {
    goal: 'Gain muscle',
    experienceLevel: 'INTERMEDIATE',
    availableDays: 4,
    minutesPerSession: 75,
    limitations: [],
    updatedAt: daysAgo(12),
  },
  'mem-103': {
    goal: 'Improve endurance',
    experienceLevel: 'BEGINNER',
    availableDays: 3,
    minutesPerSession: 45,
    limitations: ['Mild asthma: build intensity gradually'],
    updatedAt: daysAgo(30),
  },
  'mem-104': {
    goal: null,
    experienceLevel: null,
    availableDays: 2,
    minutesPerSession: null,
    limitations: [],
    updatedAt: null,
  },
  'mem-105': {
    goal: 'Mobility & recovery',
    experienceLevel: 'BEGINNER',
    availableDays: 3,
    minutesPerSession: 40,
    limitations: ['Lower back pain: no heavy spinal loading'],
    updatedAt: daysAgo(8),
  },
  'mem-106': {
    goal: 'Build strength',
    experienceLevel: 'ADVANCED',
    availableDays: 5,
    minutesPerSession: 90,
    limitations: [],
    updatedAt: daysAgo(45),
  },
  'mem-107': {
    goal: 'Lose weight',
    experienceLevel: 'INTERMEDIATE',
    availableDays: 4,
    minutesPerSession: 60,
    limitations: ['Knee discomfort: avoid jumping'],
    updatedAt: daysAgo(5),
  },
  'mem-108': {
    goal: 'Improve posture',
    experienceLevel: 'BEGINNER',
    availableDays: 3,
    minutesPerSession: 45,
    limitations: ['Shoulder impingement: no overhead pressing'],
    updatedAt: daysAgo(15),
  },
};

const item = (
  id: string,
  name: string,
  category: EquipmentCategory,
  muscleGroups: string[],
  status: BranchEquipment['status'] = 'WORKING'
): BranchEquipment => ({ id, name, category, muscleGroups, status });

/** Equipment per branch (FR-EQP-01). */
export const SAMPLE_EQUIPMENT: Record<string, BranchEquipment[]> = {
  'Bole Main Branch': [
    item('eq-1', 'Barbells & squat racks', 'FREE_WEIGHTS', ['Legs', 'Back', 'Chest']),
    item('eq-2', 'Dumbbells (2–40 kg)', 'FREE_WEIGHTS', ['Full body']),
    item('eq-3', 'Cable station', 'MACHINES', ['Back', 'Chest', 'Shoulders']),
    item('eq-4', 'Leg press', 'MACHINES', ['Legs']),
    item('eq-5', 'Treadmills', 'CARDIO', ['Cardio']),
    item('eq-6', 'Rowing machine', 'CARDIO', ['Cardio', 'Back'], 'OUT_OF_ORDER'),
    item('eq-7', 'Mats & bands', 'BODYWEIGHT', ['Core', 'Mobility']),
  ],
  'Kazanchis Branch': [
    item('eq-11', 'Dumbbells (2–25 kg)', 'FREE_WEIGHTS', ['Full body']),
    item('eq-12', 'Kettlebells', 'FUNCTIONAL', ['Full body']),
    item('eq-13', 'Cable station', 'MACHINES', ['Back', 'Chest', 'Shoulders']),
    item('eq-14', 'Treadmills & bikes', 'CARDIO', ['Cardio']),
    item('eq-15', 'Mats & bands', 'BODYWEIGHT', ['Core', 'Mobility']),
  ],
};

export const SAMPLE_USAGE = { used: 37, limit: 200 };

type Move = {
  name: string;
  needs: EquipmentCategory;
  /** A specific item the branch must have working (matched against equipment names). */
  item?: RegExp;
  pattern:
    | 'squat'
    | 'hinge'
    | 'push'
    | 'pull'
    | 'overhead'
    | 'lunge'
    | 'jump'
    | 'core'
    | 'cardio'
    | 'mobility';
};

const LIBRARY: Move[] = [
  { name: 'Barbell back squat', needs: 'FREE_WEIGHTS', pattern: 'squat', item: /barbell/i },
  { name: 'Goblet squat', needs: 'FREE_WEIGHTS', pattern: 'squat' },
  { name: 'Leg press', needs: 'MACHINES', pattern: 'squat', item: /leg press/i },
  { name: 'Romanian deadlift', needs: 'FREE_WEIGHTS', pattern: 'hinge', item: /barbell/i },
  { name: 'Kettlebell swing', needs: 'FUNCTIONAL', pattern: 'hinge', item: /kettlebell/i },
  { name: 'Glute bridge', needs: 'BODYWEIGHT', pattern: 'hinge' },
  { name: 'Dumbbell bench press', needs: 'FREE_WEIGHTS', pattern: 'push' },
  { name: 'Push-ups', needs: 'BODYWEIGHT', pattern: 'push' },
  { name: 'Cable chest press', needs: 'MACHINES', pattern: 'push', item: /cable/i },
  { name: 'Seated cable row', needs: 'MACHINES', pattern: 'pull', item: /cable/i },
  { name: 'One-arm dumbbell row', needs: 'FREE_WEIGHTS', pattern: 'pull' },
  { name: 'Lat pulldown', needs: 'MACHINES', pattern: 'pull', item: /cable|pulldown/i },
  { name: 'Dumbbell shoulder press', needs: 'FREE_WEIGHTS', pattern: 'overhead' },
  { name: 'Walking lunges', needs: 'FREE_WEIGHTS', pattern: 'lunge' },
  { name: 'Box jumps', needs: 'FUNCTIONAL', pattern: 'jump', item: /box/i },
  { name: 'Dead bug', needs: 'BODYWEIGHT', pattern: 'core' },
  { name: 'Side plank', needs: 'BODYWEIGHT', pattern: 'core' },
  { name: 'Treadmill intervals', needs: 'CARDIO', pattern: 'cardio', item: /treadmill/i },
  { name: 'Easy treadmill run', needs: 'CARDIO', pattern: 'cardio', item: /treadmill/i },
  { name: 'Hip 90/90 switches', needs: 'BODYWEIGHT', pattern: 'mobility' },
  { name: 'Band pull-aparts', needs: 'BODYWEIGHT', pattern: 'mobility' },
];

const DAY_PATTERNS: Move['pattern'][][] = [
  ['squat', 'push', 'pull', 'core'],
  ['hinge', 'pull', 'push', 'cardio'],
  ['squat', 'overhead', 'pull', 'mobility'],
  ['hinge', 'push', 'lunge', 'core'],
  ['cardio', 'pull', 'squat', 'mobility'],
];

/**
 * Stands in for the LLM: a structured draft from the profile, the working equipment and the
 * trainer's constraints. Recorded limitations remove unsafe movement patterns (NFR-20).
 */
export function sampleGenerate(
  profile: FitnessProfile,
  equipment: BranchEquipment[],
  constraints: TrainerConstraints
) {
  const workingItems = equipment.filter((e) => e.status === 'WORKING');
  const working = new Set(workingItems.map((e) => e.category));
  const hasItem = (move: Move) => !move.item || workingItems.some((e) => move.item!.test(e.name));
  const limits = profile.limitations.join(' ').toLowerCase();
  const avoid = `${constraints.avoid} ${limits}`.toLowerCase();
  const banned = new Set<Move['pattern']>();
  if (/knee|jump/.test(avoid)) banned.add('jump').add('lunge');
  if (/back|spinal/.test(avoid)) banned.add('hinge');
  if (/shoulder|overhead/.test(avoid)) banned.add('overhead');
  const usable = LIBRARY.filter(
    (move) =>
      working.has(move.needs) &&
      hasItem(move) &&
      !banned.has(move.pattern) &&
      !avoid.includes(move.name.toLowerCase())
  );

  const goal = (profile.goal ?? '').toLowerCase();
  const dose = /strength/.test(goal)
    ? { sets: 4, reps: '5', rest: 150 }
    : /muscle/.test(goal)
      ? { sets: 3, reps: '8–12', rest: 90 }
      : /mobility|posture/.test(goal)
        ? { sets: 2, reps: '10–12', rest: 45 }
        : { sets: 3, reps: '12–15', rest: 60 };
  const level =
    profile.experienceLevel === 'BEGINNER' ? -1 : profile.experienceLevel === 'ADVANCED' ? 1 : 0;
  const intensity =
    constraints.intensity === 'LIGHT' ? -1 : constraints.intensity === 'HARD' ? 1 : 0;
  const sets = Math.min(6, Math.max(1, dose.sets + level + intensity));
  const minutes = constraints.maxMinutes ?? profile.minutesPerSession ?? 60;
  const perDay = Math.max(2, Math.min(5, Math.floor(minutes / 12)));
  const days = Math.max(
    1,
    Math.min(constraints.trainingDays, profile.availableDays ?? constraints.trainingDays, 5)
  );

  const exercises: Omit<WorkoutExercise, 'id'>[] = [];
  const used = new Set<string>();
  for (let day = 1; day <= days; day++) {
    for (const pattern of DAY_PATTERNS[day - 1].slice(0, perDay)) {
      const move =
        usable.find((m) => m.pattern === pattern && !used.has(m.name)) ??
        usable.find((m) => m.pattern === pattern);
      if (!move) continue;
      used.add(move.name);
      const cardio = pattern === 'cardio';
      exercises.push({
        day,
        exercise: move.name,
        sets: cardio ? 1 : sets,
        reps: cardio
          ? `${Math.min(30, Math.round(minutes / 3))} min`
          : pattern === 'core'
            ? '30 s'
            : dose.reps,
        restSeconds: cardio ? null : pattern === 'core' || pattern === 'mobility' ? 30 : dose.rest,
        notes: null,
      });
    }
  }

  const reasons = [
    `${days} training ${days === 1 ? 'day' : 'days'} of about ${minutes} minutes`,
    `sets and reps chosen for "${profile.goal}" at ${profile.experienceLevel?.toLowerCase() ?? 'unknown'} level`,
    constraints.intensity !== 'MODERATE'
      ? `${constraints.intensity.toLowerCase()} intensity as requested`
      : null,
    banned.size > 0
      ? `left out ${[...banned].join(', ')} movements because of recorded limitations or your constraints`
      : null,
    equipment.some((e) => e.status === 'OUT_OF_ORDER') ? 'out-of-order equipment not used' : null,
    constraints.focus.trim() ? `focus: ${constraints.focus.trim()}` : null,
  ].filter(Boolean);

  return {
    title: `${profile.goal} · ${days}-Day Plan`,
    goal: profile.goal ?? 'General fitness',
    rationale: `Drafted with ${reasons.join('; ')}.`,
    exercises,
  };
}
