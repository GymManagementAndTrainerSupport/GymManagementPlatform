import { parseMemberQrString } from '@/features/members/membership/services/member-qr.service';
import { matchesMemberCode } from '@/shared/utils/member-code';
import type {
  BranchQrCredential,
  DeskCheckInEligibleMember,
  DeskCheckInEvaluation,
  DeskCheckInFeedItem,
  DeskCheckInMethod,
} from '../types/desk-check-in.types';

export const BRANCH_QR_TTL_SECONDS = 30;
export const DUPLICATE_WINDOW_MS = 60_000;

const BRANCH_QR_PREFIX = 'BRANCHQR';
const BRANCH_QR_VERSION = '1';

function buildBranchToken(gymId: string, branchId: string, expiresEpochSec: number): string {
  const seed = `${gymId}:${branchId}:${expiresEpochSec}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x85ebca77) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(4, '0').slice(0, 4)}`;
}

/**
 * Generates a rotating 30-second branch QR credential for self-service member check-ins (SRS FR-ATT-01).
 */
export function generateBranchQrCredential(
  context: { gymId: string; branchId: string; branchName: string },
  referenceDate: Date = new Date()
): BranchQrCredential {
  const issuedMs = referenceDate.getTime();
  const expiresMs = issuedMs + BRANCH_QR_TTL_SECONDS * 1000;
  const expiresEpochSec = Math.floor(expiresMs / 1000);
  const token = buildBranchToken(context.gymId, context.branchId, expiresEpochSec);

  const qrString = [
    BRANCH_QR_PREFIX,
    BRANCH_QR_VERSION,
    context.gymId,
    context.branchId,
    String(expiresEpochSec),
    token,
  ].join('|');

  return {
    branchId: context.branchId,
    branchName: context.branchName,
    gymId: context.gymId,
    qrString,
    issuedAt: new Date(issuedMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    ttlSeconds: BRANCH_QR_TTL_SECONDS,
    isDemoCredential: true,
  };
}

export function parseBranchQrString(rawQrString: string): {
  gymId: string;
  branchId: string;
  expiresAt: string;
  token: string;
} | null {
  const parts = rawQrString.trim().split('|');
  if (parts.length !== 6) return null;
  const [prefix, version, gymId, branchId, expiresEpochStr, token] = parts;
  if (prefix !== BRANCH_QR_PREFIX || version !== BRANCH_QR_VERSION) return null;
  if (!gymId || !branchId || !/^[a-f0-9]{12}$/i.test(token)) return null;

  const expiresEpochSec = Number(expiresEpochStr);
  if (!Number.isInteger(expiresEpochSec) || expiresEpochSec <= 0) return null;

  return {
    gymId,
    branchId,
    expiresAt: new Date(expiresEpochSec * 1000).toISOString(),
    token,
  };
}

function rejected(
  args: Omit<DeskCheckInEvaluation, 'status' | 'feedEntry'> & { status?: 'REJECTED' }
): DeskCheckInEvaluation {
  return {
    ...args,
    status: 'REJECTED',
    feedEntry: null,
  };
}

/**
 * Evaluates a member's eligibility using the exact SRS FR-ATT-06 / FR-ATT-07 sequence:
 * 1. QR token validity (when QR scanning is involved)
 * 2. Member belongs to current gym (and account is not deactivated)
 * 3. Membership active today
 * 4. Branch coverage allows this branch
 * 5. No accepted check-in for the same member & branch within the last 60 seconds
 */
export function evaluateMemberEligibility(args: {
  member: DeskCheckInEligibleMember | null;
  lookupLabel?: string;
  gymId: string;
  branchName: string;
  method: DeskCheckInMethod;
  recentFeed: DeskCheckInFeedItem[];
  requireConfirmation?: boolean;
  referenceDate?: Date;
}): DeskCheckInEvaluation {
  const now = args.referenceDate ?? new Date();
  const nowIso = now.toISOString();
  const { member, gymId, branchName, method, recentFeed } = args;

  // Step 2: Member belongs to current gym
  if (!member || member.gymId !== gymId) {
    return rejected({
      outcome: 'MEMBER_NOT_FOUND',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: null,
      memberCode: args.lookupLabel ?? null,
      membershipPlanName: null,
      membershipStatus: null,
      membershipExpiresAt: null,
      branchEligible: null,
      reason: args.lookupLabel
        ? `No gym member found matching code ${args.lookupLabel}.`
        : 'No matching gym member found in this gym.',
    });
  }

  if (member.accountStatus === 'DEACTIVATED') {
    return rejected({
      outcome: 'ACCOUNT_DEACTIVATED',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: false,
      reason: 'Member account is deactivated and cannot check in.',
    });
  }

  // Step 3: Membership active today
  if (!member.membershipPlanName) {
    return rejected({
      outcome: 'INACTIVE_MEMBERSHIP',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: null,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: false,
      reason: 'Member does not have an active membership plan yet.',
    });
  }

  if (member.membershipStatus === 'PENDING' || member.membershipStatus === 'CANCELLED') {
    return rejected({
      outcome: 'INACTIVE_MEMBERSHIP',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: false,
      reason:
        member.membershipStatus === 'PENDING'
          ? 'Membership payment is pending confirmation.'
          : 'Membership has been cancelled.',
    });
  }

  const expiryMs = member.membershipExpiresAt ? Date.parse(member.membershipExpiresAt) : null;
  if (
    member.membershipStatus === 'EXPIRED' ||
    (expiryMs !== null && Number.isFinite(expiryMs) && expiryMs < now.getTime())
  ) {
    return rejected({
      outcome: 'EXPIRED_MEMBERSHIP',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: 'EXPIRED',
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: false,
      reason: `${member.membershipPlanName} has expired. Renew membership to restore check-in access.`,
    });
  }

  const startMs = member.membershipStartsAt ? Date.parse(member.membershipStartsAt) : null;
  if (startMs !== null && Number.isFinite(startMs) && startMs > now.getTime()) {
    return rejected({
      outcome: 'NOT_STARTED_MEMBERSHIP',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: false,
      reason: 'Membership start date has not arrived yet.',
    });
  }

  // Step 4: Branch coverage
  const branchEligible = member.allowedBranchNames.includes(branchName);
  if (!branchEligible) {
    return rejected({
      outcome: 'BRANCH_INELIGIBLE',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: false,
      reason: `Plan covers ${member.branchCoverageLabel}, not ${branchName}.`,
    });
  }

  // Step 5: 60-second duplicate prevention (FR-ATT-07)
  const latestSameBranch = recentFeed.find(
    (item) =>
      item.gymId === gymId &&
      item.memberId === member.id &&
      item.branchName === branchName &&
      now.getTime() - Date.parse(item.checkedInAt) >= 0 &&
      now.getTime() - Date.parse(item.checkedInAt) < DUPLICATE_WINDOW_MS
  );

  if (latestSameBranch) {
    const secondsAgo = Math.max(
      1,
      Math.floor((now.getTime() - Date.parse(latestSameBranch.checkedInAt)) / 1000)
    );
    return rejected({
      outcome: 'DUPLICATE_WITHIN_60S',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: true,
      reason: `Duplicate check-in blocked: already checked in at ${branchName} ${secondsAgo}s ago (60-second guard).`,
    });
  }

  if (args.requireConfirmation) {
    return {
      status: 'PENDING_CONFIRMATION',
      outcome: 'AWAITING_CONFIRMATION',
      method,
      branchName,
      evaluatedAt: nowIso,
      memberName: member.fullName,
      memberCode: member.memberCode,
      membershipPlanName: member.membershipPlanName,
      membershipStatus: member.membershipStatus,
      membershipExpiresAt: member.membershipExpiresAt,
      branchEligible: true,
      reason: `Eligible to check in at ${branchName}. Confirm to record arrival.`,
      feedEntry: null,
    };
  }

  return {
    status: 'ACCEPTED',
    outcome: 'ACCEPTED',
    method,
    branchName,
    evaluatedAt: nowIso,
    memberName: member.fullName,
    memberCode: member.memberCode,
    membershipPlanName: member.membershipPlanName,
    membershipStatus: member.membershipStatus,
    membershipExpiresAt: member.membershipExpiresAt,
    branchEligible: true,
    reason: `Check-in accepted at ${branchName}.`,
    feedEntry: {
      id: `ci-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      gymId,
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      branchName,
      method,
      checkedInAt: nowIso,
      isNewlyRecorded: true,
    },
  };
}

/**
 * Validates a scanned personal Member QR string (Step 1) and delegates Steps 2–5 to `evaluateMemberEligibility`.
 */
export function evaluateMemberQrScan(args: {
  rawQrString: string;
  members: DeskCheckInEligibleMember[];
  gymId: string;
  branchName: string;
  recentFeed: DeskCheckInFeedItem[];
  referenceDate?: Date;
}): DeskCheckInEvaluation {
  const now = args.referenceDate ?? new Date();
  const nowIso = now.toISOString();
  const parsed = parseMemberQrString(args.rawQrString);

  if (!parsed) {
    return rejected({
      outcome: 'INVALID_QR',
      method: 'MEMBER_QR_SCAN',
      branchName: args.branchName,
      evaluatedAt: nowIso,
      memberName: null,
      memberCode: null,
      membershipPlanName: null,
      membershipStatus: null,
      membershipExpiresAt: null,
      branchEligible: null,
      reason: 'Unrecognized QR code. Ask the member to show their gym pass QR.',
    });
  }

  const matchedMember =
    args.members.find(
      (member) =>
        member.gymId === parsed.gymId && matchesMemberCode(member.memberCode, parsed.memberCode)
    ) ?? null;

  if (Date.parse(parsed.expiresAt) < now.getTime()) {
    return rejected({
      outcome: 'EXPIRED_QR_TOKEN',
      method: 'MEMBER_QR_SCAN',
      branchName: args.branchName,
      evaluatedAt: nowIso,
      memberName: matchedMember?.fullName ?? null,
      memberCode: matchedMember?.memberCode ?? parsed.memberCode,
      membershipPlanName: matchedMember?.membershipPlanName ?? null,
      membershipStatus: matchedMember?.membershipStatus ?? null,
      membershipExpiresAt: matchedMember?.membershipExpiresAt ?? null,
      branchEligible: null,
      reason: 'Member QR pass expired (60-second limit). Ask the member to refresh their pass.',
    });
  }

  return evaluateMemberEligibility({
    member: matchedMember,
    lookupLabel: parsed.memberCode,
    gymId: args.gymId,
    branchName: args.branchName,
    method: 'MEMBER_QR_SCAN',
    recentFeed: args.recentFeed,
    requireConfirmation: false,
    referenceDate: now,
  });
}

/**
 * Validates a self-service scan against the rotating 30-second branch QR code (FR-ATT-01 + FR-ATT-06/07).
 */
export function evaluateBranchQrSelfCheckIn(args: {
  branchQrString: string;
  member: DeskCheckInEligibleMember | null;
  gymId: string;
  branchId: string;
  branchName: string;
  recentFeed: DeskCheckInFeedItem[];
  referenceDate?: Date;
}): DeskCheckInEvaluation {
  const now = args.referenceDate ?? new Date();
  const nowIso = now.toISOString();
  const parsedBranchQr = parseBranchQrString(args.branchQrString);

  if (
    !parsedBranchQr ||
    parsedBranchQr.gymId !== args.gymId ||
    parsedBranchQr.branchId !== args.branchId
  ) {
    return rejected({
      outcome: 'INVALID_QR',
      method: 'SELF_SERVICE_QR',
      branchName: args.branchName,
      evaluatedAt: nowIso,
      memberName: args.member?.fullName ?? null,
      memberCode: args.member?.memberCode ?? null,
      membershipPlanName: args.member?.membershipPlanName ?? null,
      membershipStatus: args.member?.membershipStatus ?? null,
      membershipExpiresAt: args.member?.membershipExpiresAt ?? null,
      branchEligible: null,
      reason: 'Invalid branch QR token for this counter.',
    });
  }

  if (Date.parse(parsedBranchQr.expiresAt) < now.getTime()) {
    return rejected({
      outcome: 'EXPIRED_QR_TOKEN',
      method: 'SELF_SERVICE_QR',
      branchName: args.branchName,
      evaluatedAt: nowIso,
      memberName: args.member?.fullName ?? null,
      memberCode: args.member?.memberCode ?? null,
      membershipPlanName: args.member?.membershipPlanName ?? null,
      membershipStatus: args.member?.membershipStatus ?? null,
      membershipExpiresAt: args.member?.membershipExpiresAt ?? null,
      branchEligible: null,
      reason: 'Branch QR code expired (30-second window). Scan the newly refreshed QR code.',
    });
  }

  return evaluateMemberEligibility({
    member: args.member,
    gymId: args.gymId,
    branchName: args.branchName,
    method: 'SELF_SERVICE_QR',
    recentFeed: args.recentFeed,
    requireConfirmation: false,
    referenceDate: now,
  });
}
