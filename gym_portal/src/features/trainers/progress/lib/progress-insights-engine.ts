import { isWithinRange } from './progress-metrics';
import type {
  ActionableProgressInsight,
  AiProgressInsightsResponse,
  AttendanceCheckInRecord,
} from '../types/ai-progress-insights.types';
import type {
  BodyMeasurementRecord,
  ProgressMemberSummary,
  ProgressTimeRange,
  WorkoutProgressLog,
} from '../types/member-progress.types';

const MAX_INSIGHTS = 4;

/**
 * Deterministic, actionable demo analyzer (SRS v2.0 FR-AI-09).
 * Derives up to 3-4 prioritized insights directly from mock attendance, workout logs,
 * performance loads, and measurements without repeating raw tables or adding generic filler.
 */
export function analyzeMemberProgressForInsights({
  member,
  range,
  attendance,
  measurementsNewestFirst,
  workoutLogsNewestFirst,
  referenceDate = new Date(),
}: {
  member: ProgressMemberSummary;
  range: ProgressTimeRange;
  attendance: AttendanceCheckInRecord[];
  measurementsNewestFirst: BodyMeasurementRecord[];
  workoutLogsNewestFirst: WorkoutProgressLog[];
  referenceDate?: Date;
}): AiProgressInsightsResponse {
  const scopedAttendance = attendance
    .filter((a) => isWithinRange(a.checkedInAt, range, referenceDate))
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt));

  const hasEnoughLogs = workoutLogsNewestFirst.length >= 2;
  const hasEnoughMeasurements = measurementsNewestFirst.length >= 2;
  const hasEnoughAttendance = scopedAttendance.length >= 4;

  if (!hasEnoughLogs && !hasEnoughMeasurements && !hasEnoughAttendance) {
    return {
      ok: true,
      status: 'insufficient_data',
      reason: `Not enough historical records exist for ${member.fullName} in this time period to generate reliable recommendations.`,
    };
  }

  const insights: ActionableProgressInsight[] = [];

  // 1. Attendance & workout completion pattern check
  const halfWindowDays = range === '90d' ? 45 : 14;
  const latestCutoff = referenceDate.getTime() - halfWindowDays * 86_400_000;
  const priorCutoff = referenceDate.getTime() - halfWindowDays * 2 * 86_400_000;

  const latestVisits = scopedAttendance.filter(
    (a) => new Date(a.checkedInAt).getTime() >= latestCutoff
  ).length;
  const priorVisits = scopedAttendance.filter((a) => {
    const t = new Date(a.checkedInAt).getTime();
    return t >= priorCutoff && t < latestCutoff;
  }).length;

  const chronoLogs = [...workoutLogsNewestFirst].reverse();
  const mid = Math.floor(chronoLogs.length / 2);
  const earlierLogs = chronoLogs.slice(0, mid);
  const latestLogs = chronoLogs.slice(mid);

  const earlierRate =
    earlierLogs.length > 0
      ? earlierLogs.filter((l) => l.status === 'COMPLETED').length / earlierLogs.length
      : null;
  const latestRate =
    latestLogs.length > 0
      ? latestLogs.filter((l) => l.status === 'COMPLETED').length / latestLogs.length
      : null;

  const attendanceDropped = priorVisits > 0 && latestVisits < priorVisits * 0.7;
  const attendanceIncreased = priorVisits > 0 && latestVisits > priorVisits * 1.25;
  const completionDropped =
    earlierRate !== null &&
    latestRate !== null &&
    workoutLogsNewestFirst.length >= 4 &&
    latestRate < earlierRate;
  const completionImproved =
    earlierRate !== null &&
    latestRate !== null &&
    workoutLogsNewestFirst.length >= 4 &&
    latestRate > earlierRate;

  if (attendanceDropped || completionDropped) {
    insights.push({
      id: 'insight-consistency-drop',
      priority: 'ATTENTION',
      title: 'Declining attendance and session completion',
      interpretation:
        'Recent branch check-ins and finished workouts have slowed down compared with earlier in the period.',
      actionOrQuestion:
        'Check in with the member to see if schedule conflicts, fatigue, or session length are getting in the way.',
    });
  } else if (attendanceIncreased || completionImproved) {
    insights.push({
      id: 'insight-consistency-up',
      priority: 'POSITIVE',
      title: 'Stronger weekly adherence',
      interpretation:
        'Recent check-ins and scheduled session completions show improved momentum compared with the start of the period.',
      actionOrQuestion:
        'Reinforce the current training cadence and confirm recovery remains comfortable.',
    });
  }

  // 2. Partial / missed session check when overall attendance hasn't already flagged a drop
  const partialCount = workoutLogsNewestFirst.filter((l) => l.status === 'PARTIAL').length;
  const missedCount = workoutLogsNewestFirst.filter((l) => l.status === 'MISSED').length;
  if (!attendanceDropped && !completionDropped && (partialCount > 0 || missedCount > 0)) {
    insights.push({
      id: 'insight-incomplete-sessions',
      priority: 'FOLLOW_UP',
      title: 'Incomplete or skipped sessions noted',
      interpretation:
        'At least one recent scheduled workout was cut short or missed even though overall attendance stayed steady.',
      actionOrQuestion:
        'Ask whether exercise volume, time constraints, or joint comfort affected the unfinished session.',
    });
  }

  // 3. Multi-week plateau checks (only when >= 3 records span >= 14 days)
  const exerciseHistory = new Map<string, { loggedAt: string; loadKg: number }[]>();
  for (const log of chronoLogs) {
    for (const ex of log.exercises) {
      if (ex.loadKg === null) continue;
      const list = exerciseHistory.get(ex.exercise) ?? [];
      list.push({ loggedAt: log.loggedAt, loadKg: ex.loadKg });
      exerciseHistory.set(ex.exercise, list);
    }
  }

  let hasLoadProgression = false;
  let stalledExercise: string | null = null;

  for (const [exerciseName, points] of exerciseHistory.entries()) {
    if (points.length < 2) continue;
    const first = points[0];
    const last = points[points.length - 1];
    const diff = Number((last.loadKg - first.loadKg).toFixed(1));
    const spanDays =
      (new Date(last.loggedAt).getTime() - new Date(first.loggedAt).getTime()) / 86_400_000;

    if (diff > 0) hasLoadProgression = true;
    else if (diff === 0 && points.length >= 3 && spanDays >= 14 && !stalledExercise) {
      stalledExercise = exerciseName;
    }
  }

  let measurementPlateau = false;
  let weightDelta: number | null = null;
  if (measurementsNewestFirst.length >= 2) {
    const earliest = measurementsNewestFirst[measurementsNewestFirst.length - 1];
    const latest = measurementsNewestFirst[0];
    const spanDays =
      (new Date(latest.recordedAt).getTime() - new Date(earliest.recordedAt).getTime()) /
      86_400_000;

    if (earliest.weightKg !== null && latest.weightKg !== null) {
      weightDelta = Number((latest.weightKg - earliest.weightKg).toFixed(1));
    }

    if (measurementsNewestFirst.length >= 3 && spanDays >= 14) {
      const weights = measurementsNewestFirst
        .map((m) => m.weightKg)
        .filter((w): w is number => w !== null);
      const waists = measurementsNewestFirst
        .map((m) => m.waistCm)
        .filter((w): w is number => w !== null);
      const weightSpread = weights.length >= 3 ? Math.max(...weights) - Math.min(...weights) : null;
      const waistSpread = waists.length >= 3 ? Math.max(...waists) - Math.min(...waists) : null;
      if (
        weightSpread !== null &&
        weightSpread <= 0.3 &&
        (waistSpread === null || waistSpread <= 0.5)
      ) {
        measurementPlateau = true;
      }
    }
  }

  if (stalledExercise || measurementPlateau) {
    const plateauLabel =
      stalledExercise && measurementPlateau
        ? `Possible plateau in ${stalledExercise} and body composition`
        : stalledExercise
          ? `Possible plateau on ${stalledExercise}`
          : 'Possible body-measurement plateau';

    insights.push({
      id: 'insight-plateau',
      priority: 'ATTENTION',
      isPlateau: true,
      title: plateauLabel,
      interpretation: stalledExercise
        ? `Working loads on ${stalledExercise} and multi-week check-ins have held steady without measurable upward or downward movement.`
        : 'Repeated body check-ins across multiple weeks show minimal change.',
      actionOrQuestion: member.fitnessGoal
        ? `Confirm if stability aligns with "${member.fitnessGoal}" or adjust rep ranges, load targets, or nutrition guidance.`
        : 'Review whether a small training stimulus or nutrition adjustment is warranted.',
    });
  } else if (hasLoadProgression) {
    insights.push({
      id: 'insight-load-progression',
      priority: 'POSITIVE',
      title: 'Training loads are progressing safely',
      interpretation:
        'Primary exercises show steady upward load progression across recent sessions without stalling.',
      actionOrQuestion:
        'Verify form quality and perceived effort before introducing the next progression step.',
    });
  }

  // 4. Body measurement alignment or baseline follow-up
  if (weightDelta !== null && Math.abs(weightDelta) >= 0.5 && !measurementPlateau) {
    const goal = (member.fitnessGoal ?? '').toLowerCase();
    const alignsWithCut = /lose|fat|cut|weight/.test(goal) && weightDelta < 0;
    const alignsWithGain = /gain|muscle|strength/.test(goal) && weightDelta > 0;
    const isPositiveShift = alignsWithCut || alignsWithGain || /strength/.test(goal);

    insights.push({
      id: 'insight-measurement-direction',
      priority: isPositiveShift ? 'POSITIVE' : 'FOLLOW_UP',
      title: 'Measurable body composition shift',
      interpretation: member.fitnessGoal
        ? `Recent measurement trends reflect steady change alongside the stated goal ("${member.fitnessGoal}").`
        : 'Recent body check-ins show a clear directional shift across the selected period.',
      actionOrQuestion: isPositiveShift
        ? 'Maintain the current measurement check-in cadence to monitor the next phase.'
        : 'Confirm with the member whether the current body-weight direction matches their target.',
    });
  } else if (measurementsNewestFirst.length < 2 && workoutLogsNewestFirst.length >= 2) {
    insights.push({
      id: 'insight-measurement-baseline',
      priority: 'FOLLOW_UP',
      title: 'Body measurement baseline incomplete',
      interpretation:
        'Training logs exist for this period, but there are too few dated body measurements to track physical changes.',
      actionOrQuestion:
        'Schedule a body measurement check-in at an upcoming session if tracking composition is part of the plan.',
    });
  }

  if (insights.length === 0) {
    return {
      ok: true,
      status: 'no_meaningful_insights',
      reason:
        'Available records look consistent so far, with no significant shifts, stalls, or gaps requiring trainer action.',
    };
  }

  return {
    ok: true,
    status: 'ready',
    report: {
      id: `demo-insight-${member.id}-${range}`,
      memberId: member.id,
      memberName: member.fullName,
      range,
      generatedAt: referenceDate.toISOString(),
      isDemo: true,
      insights: insights.slice(0, MAX_INSIGHTS),
    },
  };
}
