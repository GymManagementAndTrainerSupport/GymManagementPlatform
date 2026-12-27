import type { MockMembershipRecord } from '../mocks/membership.mock';
import type {
  MemberMembershipDetails,
  MemberQrCredential,
  MemberQrPayload,
  QrVerificationCheckStep,
  QrVerificationResult,
} from '../types/membership.types';

// Mock Member QR generation & verification service aligned with SRS FR-ATT-05, FR-ATT-06 & FR-ATT-10.
//
// IMPORTANT: This is a development demonstration only. Real production member QR tokens
// must be signed server-side and verified by gym_services over authenticated kiosk/desk sessions.

const QR_TTL_SECONDS = 60; // SRS FR-ATT-05: member QR expires after 60 seconds.
const QR_PREFIX = 'GYMPASS';
const QR_VERSION = '1';

function buildDeterministicDemoToken(
  membershipId: string,
  memberCode: string,
  expiresEpochSec: number
): string {
  // Simple reversible-free hex fingerprint so each rotation yields a fresh non-trivial token string.
  const seed = `${membershipId}:${memberCode}:${expiresEpochSec}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x85ebca77) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(4, '0').slice(0, 4)}`;
}

/**
 * Generates a rotating 60-second demo QR credential for the given membership record.
 */
export function generateMemberQrCredential(
  membership: Pick<MemberMembershipDetails, 'id' | 'memberCode' | 'gymId'>,
  referenceDate: Date = new Date()
): MemberQrCredential {
  const issuedMs = referenceDate.getTime();
  const expiresMs = issuedMs + QR_TTL_SECONDS * 1000;
  const expiresEpochSec = Math.floor(expiresMs / 1000);
  const token = buildDeterministicDemoToken(membership.id, membership.memberCode, expiresEpochSec);

  const payload: MemberQrPayload = {
    version: 1,
    kind: 'MEMBER_DEMO_PASS',
    token,
    memberCode: membership.memberCode,
    membershipId: membership.id,
    gymId: membership.gymId,
    issuedAt: new Date(issuedMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
  };

  const qrString = [
    QR_PREFIX,
    QR_VERSION,
    payload.memberCode,
    payload.membershipId,
    payload.gymId,
    String(expiresEpochSec),
    payload.token,
  ].join('|');

  return {
    payload,
    qrString,
    ttlSeconds: QR_TTL_SECONDS,
    isDemoCredential: true,
  };
}

export function parseMemberQrString(rawQrString: string): MemberQrPayload | null {
  const parts = rawQrString.trim().split('|');
  if (parts.length !== 7) return null;
  const [prefix, version, memberCode, membershipId, gymId, expiresEpochStr, token] = parts;
  if (prefix !== QR_PREFIX || version !== QR_VERSION) return null;
  if (!memberCode || !membershipId || !gymId || !token) return null;
  if (!/^[a-f0-9]{12}$/i.test(token)) return null;

  const expiresEpochSec = Number(expiresEpochStr);
  if (!Number.isInteger(expiresEpochSec) || expiresEpochSec <= 0) return null;

  const issuedMs = (expiresEpochSec - QR_TTL_SECONDS) * 1000;
  const expiresMs = expiresEpochSec * 1000;

  return {
    version: 1,
    kind: 'MEMBER_DEMO_PASS',
    token,
    memberCode,
    membershipId,
    gymId,
    issuedAt: new Date(issuedMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
  };
}

function normalizeCode(code: string): string {
  // SRS FR-MEM-05: accept member code in any case and without hyphen.
  return code.replace(/-/g, '').trim().toUpperCase();
}

/**
 * Evaluates a scanned QR payload against the gym's mock membership records in the exact
 * verification order mandated by SRS FR-ATT-06:
 * 1. Token structure & expiration valid
 * 2. Membership exists in this gym
 * 3. Membership is active today
 * 4. Plan covers the selected branch
 */
export function verifyMemberQrPayload(
  rawQrString: string,
  records: MockMembershipRecord[],
  selectedBranchName: string,
  referenceDate: Date = new Date()
): QrVerificationResult {
  const verifiedAt = referenceDate.toISOString();
  const checks: QrVerificationCheckStep[] = [];
  const parsed = parseMemberQrString(rawQrString);

  if (!parsed) {
    checks.push({
      step: '1. QR token format',
      passed: false,
      detail: 'Unrecognized or malformed QR code payload.',
    });
    return {
      ok: false,
      outcome: 'INVALID_QR',
      headline: 'Identification unsuccessful',
      reason: 'Invalid or unknown QR code. Present a valid member pass QR.',
      verifiedAt,
      branchName: selectedBranchName,
      evaluatedPayload: null,
      checks,
      memberSummary: null,
      isDemoSimulation: true,
    };
  }

  const expiresMs = Date.parse(parsed.expiresAt);
  if (expiresMs < referenceDate.getTime()) {
    checks.push({
      step: '1. QR token validity (60s TTL)',
      passed: false,
      detail: 'QR token expired. Refresh the member pass QR and scan again.',
    });
    return {
      ok: false,
      outcome: 'EXPIRED_QR_TOKEN',
      headline: 'QR code expired',
      reason: 'This rotating QR credential has exceeded its 60-second window.',
      verifiedAt,
      branchName: selectedBranchName,
      evaluatedPayload: parsed,
      checks,
      memberSummary: null,
      isDemoSimulation: true,
    };
  }

  checks.push({
    step: '1. QR token validity (60s TTL)',
    passed: true,
    detail: `Valid demo token ${parsed.token}`,
  });

  // Step 2: Membership exists in this gym
  const matchedRecord = records.find(
    (rec) =>
      rec.id === parsed.membershipId &&
      rec.gymId === parsed.gymId &&
      normalizeCode(rec.memberCode) === normalizeCode(parsed.memberCode)
  );

  if (!matchedRecord) {
    checks.push({
      step: '2. Membership lookup',
      passed: false,
      detail: `No membership record found for code ${parsed.memberCode} in gym ${parsed.gymId}.`,
    });
    return {
      ok: false,
      outcome: 'INVALID_QR',
      headline: 'Identification unsuccessful',
      reason: 'No matching membership record was found for this QR code.',
      verifiedAt,
      branchName: selectedBranchName,
      evaluatedPayload: parsed,
      checks,
      memberSummary: null,
      isDemoSimulation: true,
    };
  }

  checks.push({
    step: '2. Membership lookup',
    passed: true,
    detail: `${matchedRecord.memberName} (${matchedRecord.memberCode})`,
  });

  const summary = {
    fullName: matchedRecord.memberName,
    memberCode: matchedRecord.memberCode,
    planName: matchedRecord.planName,
    status: matchedRecord.status,
    expiresAt: matchedRecord.expiresAt,
  };

  // Step 3: Active today
  const membershipExpiredByDate = Date.parse(matchedRecord.expiresAt) < referenceDate.getTime();
  if (
    matchedRecord.status === 'EXPIRED' ||
    (matchedRecord.status === 'ACTIVE' && membershipExpiredByDate)
  ) {
    checks.push({
      step: '3. Active membership today',
      passed: false,
      detail: 'Membership term has expired and requires renewal.',
    });
    return {
      ok: false,
      outcome: 'EXPIRED_MEMBERSHIP',
      headline: 'Membership expired',
      reason: `${matchedRecord.planName} has expired. Renew membership to restore branch access.`,
      verifiedAt,
      branchName: selectedBranchName,
      evaluatedPayload: parsed,
      checks,
      memberSummary: { ...summary, status: 'EXPIRED' },
      isDemoSimulation: true,
    };
  }

  if (matchedRecord.status === 'PENDING' || matchedRecord.status === 'CANCELLED') {
    checks.push({
      step: '3. Active membership today',
      passed: false,
      detail: `Membership status is ${matchedRecord.status}.`,
    });
    return {
      ok: false,
      outcome: 'INACTIVE_STATUS',
      headline: 'Membership inactive',
      reason:
        matchedRecord.status === 'PENDING'
          ? 'Membership payment is still pending confirmation.'
          : 'Membership has been cancelled.',
      verifiedAt,
      branchName: selectedBranchName,
      evaluatedPayload: parsed,
      checks,
      memberSummary: summary,
      isDemoSimulation: true,
    };
  }

  checks.push({
    step: '3. Active membership today',
    passed: true,
    detail: `${matchedRecord.planName} is active`,
  });

  // Step 4: Branch coverage
  const branchAllowed = matchedRecord.allowedBranchNames.includes(selectedBranchName);
  if (!branchAllowed) {
    checks.push({
      step: '4. Branch coverage',
      passed: false,
      detail: `${matchedRecord.planName} does not cover ${selectedBranchName}.`,
    });
    return {
      ok: false,
      outcome: 'WRONG_BRANCH',
      headline: 'Branch not covered',
      reason: `This plan covers ${matchedRecord.branchCoverageLabel}, not ${selectedBranchName}.`,
      verifiedAt,
      branchName: selectedBranchName,
      evaluatedPayload: parsed,
      checks,
      memberSummary: summary,
      isDemoSimulation: true,
    };
  }

  checks.push({
    step: '4. Branch coverage',
    passed: true,
    detail: `Permitted at ${selectedBranchName}`,
  });

  return {
    ok: true,
    outcome: 'ACTIVE_SUCCESS',
    headline: 'Identification successful',
    reason: `Simulated kiosk verification accepted for ${selectedBranchName}.`,
    verifiedAt,
    branchName: selectedBranchName,
    evaluatedPayload: parsed,
    checks,
    memberSummary: summary,
    isDemoSimulation: true,
  };
}
