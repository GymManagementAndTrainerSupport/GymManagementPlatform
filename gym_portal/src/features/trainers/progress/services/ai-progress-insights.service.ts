import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { analyzeMemberProgressForInsights } from '../lib/progress-insights-engine';
import { createMockMemberAttendance } from '../mocks/ai-progress-insights.mock';
import {
  getMemberProgressDetail,
  type ProgressTrainerContext,
} from './member-progress.service';
import type { AiProgressInsightsResponse } from '../types/ai-progress-insights.types';
import type { ProgressTimeRange } from '../types/member-progress.types';

// AI Progress Insights demonstration service (SRS v2.0 FR-AI-09).
//
// TODO(api): gym_services has no AI progress insights endpoint yet. When connected, this service
// will call POST /trainer/ai/progress-insights with { memberId, range } scoped to the active
// gym and assigned trainer. Mock execution throws AiProgressInsightsUnavailableError when
// mock data is disabled so real API failures never silently fall back to mock insights.

export class AiProgressInsightsUnavailableError extends Error {
  constructor(
    message = 'AI Progress Insights is not connected to a live backend AI service yet.'
  ) {
    super(message);
    this.name = 'AiProgressInsightsUnavailableError';
  }
}

export async function generateDemoProgressInsights(
  ctx: ProgressTrainerContext,
  memberId: string,
  range: ProgressTimeRange = '30d',
  options: { simulateDelayMs?: number; simulateError?: boolean; referenceDate?: Date } = {}
): Promise<AiProgressInsightsResponse> {
  if (!isMockDataEnabled()) {
    throw new AiProgressInsightsUnavailableError();
  }

  if (options.simulateError) {
    throw new AiProgressInsightsUnavailableError(
      'Unable to analyze progress records right now. Please try again.'
    );
  }

  const delay = options.simulateDelayMs ?? 700;
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  const now = options.referenceDate ?? new Date();
  const detail = await getMemberProgressDetail(ctx, memberId, range, now);
  if (!detail) {
    return {
      ok: false,
      code: 'NOT_ASSIGNED',
      message: 'This member is not assigned to you.',
    };
  }

  const gymId = ctx.gymId ?? 'mock-gym-a';
  const attendance = createMockMemberAttendance({
    trainerId: ctx.trainerId,
    gymId,
    referenceDate: now,
  }).filter(
    (row) =>
      row.trainerId === ctx.trainerId && row.gymId === gymId && row.memberId === detail.member.id
  );

  return analyzeMemberProgressForInsights({
    member: detail.member,
    range,
    attendance,
    measurementsNewestFirst: detail.measurements,
    workoutLogsNewestFirst: detail.workoutLogs,
    referenceDate: now,
  });
}
