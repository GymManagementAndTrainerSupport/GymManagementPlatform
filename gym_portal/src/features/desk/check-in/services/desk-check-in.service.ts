import { generateMemberQrCredential } from '@/features/members/membership/services/member-qr.service';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { matchesMemberCode } from '@/shared/utils/member-code';
import {
  evaluateBranchQrSelfCheckIn,
  evaluateMemberEligibility,
  evaluateMemberQrScan,
  generateBranchQrCredential,
} from '../lib/check-in-validation';
import {
  appendMockCheckInFeedItem,
  createMockCheckInMembers,
  getSeededCheckInFeed,
} from '../mocks/desk-check-in.mock';
import type {
  BranchQrCredential,
  DeskCheckInEvaluation,
  DeskCheckInFeedItem,
  DeskCheckInPageData,
} from '../types/desk-check-in.types';

// Receptionist Check-in data-access and validation service.
//
// TODO(api): gym_services does not yet expose attendance / check-in endpoints.
// When Module 6 ships, replace the `isMockDataEnabled()` branches below with authenticated
// `apiClient` calls scoped to the active gym and branch (FR-ATT-01..09):
//   GET  /attendance/branch-qr?branchId=...
//   POST /attendance/check-ins/lookup
//   POST /attendance/check-ins/manual
//   POST /attendance/check-ins/scan-member-qr
//   GET  /attendance/check-ins/feed?branchId=...

export class DeskCheckInUnavailableError extends Error {
  constructor(message = 'Check-in service is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskCheckInUnavailableError';
  }
}

function resolveContext(
  context: { gymId?: string; gymName?: string; referenceDate?: Date },
  branchId?: string
) {
  const now = context.referenceDate ?? new Date();
  const { dataset, members, demoSamples } = createMockCheckInMembers({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });
  const branches = dataset.branchOptions.filter((branch) => branch.isActive);
  const selectedBranch = branches.find((branch) => branch.id === branchId) ?? branches[0];
  if (!selectedBranch) {
    throw new DeskCheckInUnavailableError('No active branch is configured for this gym.');
  }
  const feed = getSeededCheckInFeed(dataset.gym.id, now);
  return { now, dataset, branches, selectedBranch, members, feed, demoSamples };
}

export async function getDeskCheckInData(context: {
  gymId?: string;
  gymName?: string;
  branchId?: string;
  referenceDate?: Date;
}): Promise<DeskCheckInPageData> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, branches, selectedBranch, feed, demoSamples } = resolveContext(
    context,
    context.branchId
  );

  const initialBranchQr = generateBranchQrCredential(
    {
      gymId: dataset.gym.id,
      branchId: selectedBranch.id,
      branchName: selectedBranch.name,
    },
    now
  );

  return {
    gym: dataset.gym,
    branches,
    defaultBranchId: selectedBranch.id,
    initialBranchQr,
    feed: [...feed],
    demoSamples,
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}

export async function rotateBranchQrCredential(context: {
  gymId?: string;
  gymName?: string;
  branchId: string;
  referenceDate?: Date;
}): Promise<BranchQrCredential> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, selectedBranch } = resolveContext(context, context.branchId);
  return generateBranchQrCredential(
    {
      gymId: dataset.gym.id,
      branchId: selectedBranch.id,
      branchName: selectedBranch.name,
    },
    now
  );
}

/**
 * Step 1 of Member Code Check-in (FR-ATT-04): looks up member and returns eligibility before confirmation.
 */
export async function lookupMemberCodeForCheckIn(
  context: { gymId?: string; gymName?: string; branchId: string; referenceDate?: Date },
  rawCode: string
): Promise<DeskCheckInEvaluation> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, selectedBranch, members, feed } = resolveContext(context, context.branchId);
  const trimmedCode = rawCode.trim();
  const matchedMember =
    trimmedCode.length > 0
      ? (members.find((member) => matchesMemberCode(member.memberCode, trimmedCode)) ?? null)
      : null;

  return evaluateMemberEligibility({
    member: matchedMember,
    lookupLabel: trimmedCode || undefined,
    gymId: dataset.gym.id,
    branchName: selectedBranch.name,
    method: 'MEMBER_CODE',
    recentFeed: feed,
    requireConfirmation: true,
    referenceDate: now,
  });
}

/**
 * Step 2 of Member Code Check-in (FR-ATT-04): confirms & records an eligible arrival (enforces 60s guard).
 */
export async function confirmMemberCodeCheckIn(
  context: { gymId?: string; gymName?: string; branchId: string; referenceDate?: Date },
  memberCode: string
): Promise<{ evaluation: DeskCheckInEvaluation; feed: DeskCheckInFeedItem[] }> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, selectedBranch, members, feed } = resolveContext(context, context.branchId);
  const matchedMember =
    members.find((member) => matchesMemberCode(member.memberCode, memberCode)) ?? null;

  const evaluation = evaluateMemberEligibility({
    member: matchedMember,
    lookupLabel: memberCode,
    gymId: dataset.gym.id,
    branchName: selectedBranch.name,
    method: 'MEMBER_CODE',
    recentFeed: feed,
    requireConfirmation: false,
    referenceDate: now,
  });

  if (evaluation.status === 'ACCEPTED' && evaluation.feedEntry) {
    appendMockCheckInFeedItem(evaluation.feedEntry);
  }

  return {
    evaluation,
    feed: [...getSeededCheckInFeed(dataset.gym.id, now)],
  };
}

/**
 * Scan Member QR Check-in (FR-ATT-05, FR-ATT-06): validates 60s token + member + active + branch + 60s duplicate guard.
 */
export async function verifyMemberQrCheckIn(
  context: { gymId?: string; gymName?: string; branchId: string; referenceDate?: Date },
  rawQrString: string
): Promise<{ evaluation: DeskCheckInEvaluation; feed: DeskCheckInFeedItem[] }> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, selectedBranch, members, feed } = resolveContext(context, context.branchId);
  const evaluation = evaluateMemberQrScan({
    rawQrString,
    members,
    gymId: dataset.gym.id,
    branchName: selectedBranch.name,
    recentFeed: feed,
    referenceDate: now,
  });

  if (evaluation.status === 'ACCEPTED' && evaluation.feedEntry) {
    appendMockCheckInFeedItem(evaluation.feedEntry);
  }

  return {
    evaluation,
    feed: [...getSeededCheckInFeed(dataset.gym.id, now)],
  };
}

/**
 * Self-service Branch QR scan simulation (FR-ATT-01..03, FR-ATT-06..07) for demo verification.
 */
export async function simulateSelfServiceBranchCheckIn(
  context: { gymId?: string; gymName?: string; branchId: string; referenceDate?: Date },
  params: { branchQrString: string; memberCode: string }
): Promise<{ evaluation: DeskCheckInEvaluation; feed: DeskCheckInFeedItem[] }> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, selectedBranch, members, feed } = resolveContext(context, context.branchId);
  const matchedMember =
    members.find((member) => matchesMemberCode(member.memberCode, params.memberCode)) ?? null;

  const evaluation = evaluateBranchQrSelfCheckIn({
    branchQrString: params.branchQrString,
    member: matchedMember,
    gymId: dataset.gym.id,
    branchId: selectedBranch.id,
    branchName: selectedBranch.name,
    recentFeed: feed,
    referenceDate: now,
  });

  if (evaluation.status === 'ACCEPTED' && evaluation.feedEntry) {
    appendMockCheckInFeedItem(evaluation.feedEntry);
  }

  return {
    evaluation,
    feed: [...getSeededCheckInFeed(dataset.gym.id, now)],
  };
}

/**
 * Generates a realistic demo personal Member QR string (matching Member Portal's Digital Member Card)
 * so receptionists can test the QR scanner without a second physical phone.
 */
export async function createDemoMemberQrString(
  context: { gymId?: string; gymName?: string; referenceDate?: Date },
  options: { memberCode: string; expiredToken?: boolean }
): Promise<string | null> {
  if (!isMockDataEnabled()) {
    throw new DeskCheckInUnavailableError();
  }

  const { now, dataset, members } = resolveContext(context);
  const member = members.find((item) => matchesMemberCode(item.memberCode, options.memberCode));
  if (!member) return null;

  const credentialDate = options.expiredToken ? new Date(now.getTime() - 90_000) : now;
  const credential = generateMemberQrCredential(
    {
      id: member.membershipId ?? `ms-${member.id}`,
      memberCode: member.memberCode,
      gymId: dataset.gym.id,
    },
    credentialDate
  );
  return credential.qrString;
}
