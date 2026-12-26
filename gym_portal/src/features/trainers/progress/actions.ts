'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { BodyMeasurementInput } from '@/shared/utils/measurement-validation';
import {
  AiProgressInsightsUnavailableError,
  generateDemoProgressInsights,
} from './services/ai-progress-insights.service';
import {
  correctTrainerMemberMeasurement,
  getMemberProgressDetail,
  MemberProgressUnavailableError,
  recordTrainerMemberMeasurement,
  type TrainerMeasurementMutationResult,
} from './services/member-progress.service';
import type { AiProgressInsightsResponse } from './types/ai-progress-insights.types';
import type { MemberProgressDetail, ProgressTimeRange } from './types/member-progress.types';

export type MemberProgressActionResult =
  | { ok: true; detail: MemberProgressDetail }
  | { ok: false; message: string };

const RANGES: ProgressTimeRange[] = ['30d', '90d', 'all'];
const normalizeRange = (raw: unknown): ProgressTimeRange =>
  typeof raw === 'string' && RANGES.includes(raw as ProgressTimeRange)
    ? (raw as ProgressTimeRange)
    : '30d';

export async function loadMemberProgressAction(args: {
  locale: string;
  memberId: string;
  range: unknown;
}): Promise<MemberProgressActionResult> {
  try {
    const locale =
      typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
    const session = await requirePortalSession(locale, 'trainer');
    const ctx = { trainerId: session.user.id, gymId: session.gym?.id };
    const memberId = typeof args.memberId === 'string' ? args.memberId.slice(0, 64) : '';
    const detail = await getMemberProgressDetail(ctx, memberId, normalizeRange(args.range));
    if (!detail) {
      return { ok: false, message: 'This member is not assigned to you.' };
    }
    return { ok: true, detail };
  } catch (error) {
    if (error instanceof MemberProgressUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function generateProgressInsightsAction(args: {
  locale: string;
  memberId: string;
  range: unknown;
  simulateError?: boolean;
}): Promise<AiProgressInsightsResponse> {
  try {
    const locale =
      typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
    const session = await requirePortalSession(locale, 'trainer');
    const ctx = { trainerId: session.user.id, gymId: session.gym?.id };
    const memberId = typeof args.memberId === 'string' ? args.memberId.slice(0, 64) : '';
    return await generateDemoProgressInsights(ctx, memberId, normalizeRange(args.range), {
      simulateError: isMockDataEnabled() && args.simulateError === true,
    });
  } catch (error) {
    if (error instanceof AiProgressInsightsUnavailableError) {
      return { ok: false, code: 'UNAVAILABLE', message: error.message };
    }
    throw error;
  }
}

export async function recordTrainerMeasurementAction(args: {
  locale: string;
  memberId: string;
  range: unknown;
  input: BodyMeasurementInput;
}): Promise<TrainerMeasurementMutationResult> {
  try {
    const locale =
      typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
    const session = await requirePortalSession(locale, 'trainer');
    const ctx = { trainerId: session.user.id, gymId: session.gym?.id };
    const memberId = typeof args.memberId === 'string' ? args.memberId.slice(0, 64) : '';
    const result = await recordTrainerMemberMeasurement(
      ctx,
      memberId,
      args.input,
      normalizeRange(args.range)
    );
    if (result.ok) {
      revalidatePath(`/${locale}/trainer/progress`);
    }
    return result;
  } catch (error) {
    if (error instanceof MemberProgressUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function correctTrainerMeasurementAction(args: {
  locale: string;
  memberId: string;
  recordId: string;
  range: unknown;
  input: BodyMeasurementInput;
}): Promise<TrainerMeasurementMutationResult> {
  try {
    const locale =
      typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
    const session = await requirePortalSession(locale, 'trainer');
    const ctx = { trainerId: session.user.id, gymId: session.gym?.id };
    const memberId = typeof args.memberId === 'string' ? args.memberId.slice(0, 64) : '';
    const recordId = typeof args.recordId === 'string' ? args.recordId.slice(0, 64) : '';
    const result = await correctTrainerMemberMeasurement(
      ctx,
      memberId,
      recordId,
      args.input,
      normalizeRange(args.range)
    );
    if (result.ok) {
      revalidatePath(`/${locale}/trainer/progress`);
    }
    return result;
  } catch (error) {
    if (error instanceof MemberProgressUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}
