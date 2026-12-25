'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { getMockGymMembershipContext } from './mocks/membership.mock';
import {
  generateMemberQrCredential,
  verifyMemberQrPayload,
} from './services/member-qr.service';
import { simulateMembershipRenewal } from './services/membership-renewal.service';
import { toMembershipDetails } from './services/membership.service';
import type {
  MemberQrCredential,
  QrVerificationResult,
  RenewalTransactionResult,
  SimulatedRenewalOutcome,
} from './types/membership.types';

export async function generateFreshQrAction({
  locale,
}: {
  locale: Locale;
}): Promise<MemberQrCredential | null> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  const gymCtx = getMockGymMembershipContext({
    memberId: session.user.id,
    memberName: session.user.fullName,
    memberAvatarUrl: session.user.avatarUrl,
    gymId,
    gymName,
  });

  const record = gymCtx.records.find(
    (r) => r.memberId === session.user.id && r.gymId === gymId
  );
  if (!record) return null;

  return generateMemberQrCredential(toMembershipDetails(record));
}

export async function verifyMockQrKioskAction({
  locale,
  rawQrString,
  branchName,
}: {
  locale: Locale;
  rawQrString: string;
  branchName: string;
}): Promise<QrVerificationResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  const gymCtx = getMockGymMembershipContext({
    memberId: session.user.id,
    memberName: session.user.fullName,
    memberAvatarUrl: session.user.avatarUrl,
    gymId,
    gymName,
  });

  return verifyMemberQrPayload(rawQrString, gymCtx.records, branchName);
}

export async function processSimulatedRenewalAction({
  locale,
  membershipId,
  planId,
  outcome,
  idempotencyKey,
}: {
  locale: Locale;
  membershipId: string;
  planId: string;
  outcome: SimulatedRenewalOutcome;
  idempotencyKey?: string;
}): Promise<RenewalTransactionResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const gymName = session.gym?.name ?? 'Sample Gym A';

  const result = await simulateMembershipRenewal(
    {
      memberId: session.user.id,
      memberName: session.user.fullName,
      memberAvatarUrl: session.user.avatarUrl,
      gymId,
      gymName,
    },
    {
      membershipId,
      planId,
      outcome,
      idempotencyKey,
    }
  );

  if (result.ok) {
    revalidatePath(`/${locale}/member/membership`);
    revalidatePath(`/${locale}/member/dashboard`);
  }

  return result;
}
