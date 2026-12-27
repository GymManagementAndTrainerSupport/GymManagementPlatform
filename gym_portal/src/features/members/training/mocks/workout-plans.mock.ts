// ⚠️ DEVELOPMENT MOCK DATA — mock active workout plan and scheduled calendar dates.
// Never imported directly by UI components; consumed only via member-training.service.ts.
import { addDaysIso, weekDatesFor } from '@/shared/utils/calendar-week';
import type {
  MemberActiveWorkoutPlan,
  MemberScheduledWorkoutSession,
} from '../types/member-training.types';
import { getMockExercisesForPlan } from './workout-exercises.mock';

export function createMockActiveWorkoutPlan(
  options: {
    memberId?: string;
    gymId?: string;
    referenceDate?: Date;
  } = {}
): MemberActiveWorkoutPlan {
  const now = options.referenceDate ?? new Date();
  const todayIso = now.toISOString().slice(0, 10);

  return {
    id: 'wplan-demo-1',
    memberId: options.memberId ?? 'demo-user-member',
    gymId: options.gymId ?? 'mock-gym-a',
    trainerId: 'demo-user-trainer',
    trainerName: 'Yonas Trainer',
    title: 'Lower & Core Strength 4-Day',
    goal: 'Build lower-body strength, hip stability, and core control',
    description:
      'A structured 4-day training split combining foundational lower-body strength lifts with anti-rotation core work and controlled mobility drills.',
    status: 'ACTIVE',
    durationWeeks: 8,
    startDate: addDaysIso(todayIso, -14),
    endDate: addDaysIso(todayIso, 41),
    trainingDaysPerWeek: 4,
    trainingDayLabels: ['Day 1 (Mon)', 'Day 2 (Wed)', 'Day 3 (Fri)', 'Day 4 (Sat)'],
  };
}

export type RawMockScheduledSession = Omit<MemberScheduledWorkoutSession, 'status' | 'logId'>;

const DAY_TEMPLATES = [
  {
    offsetFromMonday: 0,
    dayNumber: 1,
    dayTitle: 'Lower Body Strength',
    focusSummary: 'Quads, hinges & core bracing',
    startTime: '08:30',
  },
  {
    offsetFromMonday: 2,
    dayNumber: 2,
    dayTitle: 'Core & Hip Mobility',
    focusSummary: 'Anti-rotation & hip control',
    startTime: '17:30',
  },
  {
    offsetFromMonday: 4,
    dayNumber: 3,
    dayTitle: 'Posterior Chain & Push',
    focusSummary: 'Glutes, hamstrings & sled work',
    startTime: '09:00',
  },
  {
    offsetFromMonday: 5,
    dayNumber: 4,
    dayTitle: 'Athletic Conditioning',
    focusSummary: 'Power hinges, push-ups & carries',
    startTime: '10:00',
  },
] as const;

/**
 * Generates scheduled sessions across previous week, current week, and next week relative
 * to `referenceDate` so week navigation and today/completed/missed states work realistically.
 * Also pins one scheduled session on `todayIso` when `todayIso` falls on a rest weekday (Sun/Tue/Thu)
 * by mapping that week's closest template to today's slot so the member always sees a live "Today" workout demo.
 */
export function createMockScheduledSessions(
  options: {
    memberId?: string;
    gymId?: string;
    planId?: string;
    referenceDate?: Date;
  } = {}
): RawMockScheduledSession[] {
  const now = options.referenceDate ?? new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const memberId = options.memberId ?? 'demo-user-member';
  const gymId = options.gymId ?? 'mock-gym-a';
  const planId = options.planId ?? 'wplan-demo-1';
  const allExercises = getMockExercisesForPlan(planId);

  const currentWeekMonday = weekDatesFor(todayIso)[0];
  const weekOffsets = [-7, 0, 7];

  const sessions: RawMockScheduledSession[] = [];

  for (const weekOffset of weekOffsets) {
    const monday = addDaysIso(currentWeekMonday, weekOffset);
    const weekDates = weekDatesFor(monday);

    // Check if today already lands on one of DAY_TEMPLATES in the current week.
    const templateHasToday =
      weekOffset === 0 && DAY_TEMPLATES.some((tpl) => weekDates[tpl.offsetFromMonday] === todayIso);

    DAY_TEMPLATES.forEach((tpl, idx) => {
      let scheduledDate = weekDates[tpl.offsetFromMonday];
      // If today is Tue/Thu/Sun in the current week, shift the closest template onto today so
      // "Today's Workout" is immediately actionable during demo inspection.
      if (weekOffset === 0 && !templateHasToday) {
        const todayIdx = weekDates.indexOf(todayIso);
        if (
          (todayIdx === 1 && idx === 0) ||
          (todayIdx === 3 && idx === 2) ||
          (todayIdx === 6 && idx === 3)
        ) {
          scheduledDate = todayIso;
        }
      }

      sessions.push({
        id: `wsess-w${weekOffset}-d${tpl.dayNumber}`,
        planId,
        memberId,
        gymId,
        dayNumber: tpl.dayNumber,
        dayTitle: tpl.dayTitle,
        focusSummary: tpl.focusSummary,
        scheduledDate,
        startTime: tpl.startTime,
        exercises: allExercises.filter((ex) => ex.dayNumber === tpl.dayNumber),
      });
    });
  }

  return sessions.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}
