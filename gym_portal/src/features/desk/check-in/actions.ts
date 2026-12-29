'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  confirmMemberCodeCheckIn,
  createDemoMemberQrString,
  lookupMemberCodeForCheckIn,
  rotateBranchQrCredential,
  simulateSelfServiceBranchCheckIn,
  verifyMemberQrCheckIn,
} from './services/desk-check-in.service';
import type {
  BranchQrCredential,
  DeskCheckInEvaluation,
  DeskCheckInFeedItem,
} from './types/desk-check-in.types';

export async function rotateBranchQrAction({
  locale,
  branchId,
}: {
  locale: Locale;
  branchId: string;
}): Promise<BranchQrCredential> {
  const session = await requirePortalSession(locale, 'desk');
  return rotateBranchQrCredential({
    gymId: session.gym?.id,
    gymName: session.gym?.name,
    branchId,
  });
}

export async function lookupMemberCodeCheckInAction({
  locale,
  branchId,
  memberCode,
}: {
  locale: Locale;
  branchId: string;
  memberCode: string;
}): Promise<DeskCheckInEvaluation> {
  const session = await requirePortalSession(locale, 'desk');
  return lookupMemberCodeForCheckIn(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      branchId,
    },
    memberCode
  );
}

export async function confirmMemberCodeCheckInAction({
  locale,
  branchId,
  memberCode,
}: {
  locale: Locale;
  branchId: string;
  memberCode: string;
}): Promise<{ evaluation: DeskCheckInEvaluation; feed: DeskCheckInFeedItem[] }> {
  const session = await requirePortalSession(locale, 'desk');
  const result = await confirmMemberCodeCheckIn(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      branchId,
    },
    memberCode
  );
  if (result.evaluation.status === 'ACCEPTED') {
    revalidatePath(`/${locale}/desk/dashboard`);
    revalidatePath(`/${locale}/desk/check-in`);
  }
  return result;
}

export async function scanMemberQrCheckInAction({
  locale,
  branchId,
  rawQrString,
}: {
  locale: Locale;
  branchId: string;
  rawQrString: string;
}): Promise<{ evaluation: DeskCheckInEvaluation; feed: DeskCheckInFeedItem[] }> {
  const session = await requirePortalSession(locale, 'desk');
  const result = await verifyMemberQrCheckIn(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      branchId,
    },
    rawQrString
  );
  if (result.evaluation.status === 'ACCEPTED') {
    revalidatePath(`/${locale}/desk/dashboard`);
    revalidatePath(`/${locale}/desk/check-in`);
  }
  return result;
}

export async function simulateBranchQrSelfCheckInAction({
  locale,
  branchId,
  branchQrString,
  memberCode,
}: {
  locale: Locale;
  branchId: string;
  branchQrString: string;
  memberCode: string;
}): Promise<{ evaluation: DeskCheckInEvaluation; feed: DeskCheckInFeedItem[] }> {
  const session = await requirePortalSession(locale, 'desk');
  const result = await simulateSelfServiceBranchCheckIn(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      branchId,
    },
    { branchQrString, memberCode }
  );
  if (result.evaluation.status === 'ACCEPTED') {
    revalidatePath(`/${locale}/desk/dashboard`);
    revalidatePath(`/${locale}/desk/check-in`);
  }
  return result;
}

export async function createDemoMemberQrAction({
  locale,
  memberCode,
  expiredToken = false,
}: {
  locale: Locale;
  memberCode: string;
  expiredToken?: boolean;
}): Promise<string | null> {
  const session = await requirePortalSession(locale, 'desk');
  return createDemoMemberQrString(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    },
    { memberCode, expiredToken }
  );
}
