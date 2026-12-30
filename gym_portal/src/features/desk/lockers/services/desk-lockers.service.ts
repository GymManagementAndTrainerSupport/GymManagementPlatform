import { randomInt } from 'node:crypto';
import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  calculateLockerChangeDifference,
  calculateLockerPeriodEndDate,
  calculateLockerRenewalDates,
  canEditLockerSetup,
  canReleaseOccupiedLocker,
  getLockerMemberEligibilityError,
  getPlanPriceForLockerSize,
  hasDuplicateLockerNumber,
  isValidLockerNumber,
  normalizeLockerNumber,
} from '../lib/desk-lockers-rules';
import {
  MOCK_LOCKER_RENTAL_PLANS,
  getOrSeedGymLockersStore,
  type GymLockersStore,
} from '../mocks/desk-lockers.mock';
import type {
  AddDeskLockerInput,
  AssignDeskLockerInput,
  ChangeDeskLockerInput,
  CompleteReservedLockerInput,
  DeskLockerActionResult,
  DeskLockerAssignmentRecord,
  DeskLockerPaymentMethod,
  DeskLockerPaymentRecord,
  DeskLockerRecord,
  DeskLockersPageData,
  ReleaseDeskLockerInput,
  RenewDeskLockerInput,
  UpdateDeskLockerInput,
} from '../types/desk-lockers.types';

// Receptionist Lockers & Independent Locker Rentals data-access layer.
//
// TODO(api): gym_services does not yet expose branch locker management endpoints.
// When Locker Management ships, replace the `isMockDataEnabled()` branches below with
// authenticated `apiClient` calls scoped to the receptionist's gym and assigned branch
// (FR-PAY-01..06, FR-MEM-06..07):
//   GET   /lockers?branchId=...
//   POST  /lockers
//   PATCH /lockers/:id
//   POST  /lockers/:id/assign
//   POST  /lockers/:id/reservations/complete
//   POST  /lockers/:id/change
//   POST  /lockers/:id/renew
//   POST  /lockers/:id/release

export class DeskLockersUnavailableError extends Error {
  constructor(message = 'Lockers service is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskLockersUnavailableError';
  }
}

type ServiceContext = {
  gymId?: string;
  gymName?: string;
  branchId?: string;
  branchName?: string;
  receptionistName?: string;
  referenceDate?: Date;
};

function resolveContext(ctx: ServiceContext) {
  const now = ctx.referenceDate ?? new Date();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const isSecondary = gymId === 'mock-gym-b';
  const gymName = ctx.gymName ?? (isSecondary ? 'Sample Gym B' : 'Sample Gym A');
  const branchId = ctx.branchId ?? (isSecondary ? 'branch-b-piassa' : 'branch-a-bole');
  const branchName = ctx.branchName ?? (isSecondary ? 'Piassa Branch' : 'Bole Main Branch');
  const receptionistName = ctx.receptionistName ?? 'Hana Receptionist';
  const todayDate = now.toISOString().slice(0, 10);
  return { now, todayDate, gymId, gymName, branchId, branchName, receptionistName };
}

function gymPrefix(gymName: string): string {
  const initials = gymName
    .split(/\s+/)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
  return initials.padEnd(3, 'X');
}

function syncMembersOnLockers(
  store: GymLockersStore,
  members: DeskMemberRecord[]
): DeskLockerRecord[] {
  const memberMap = new Map(members.map((m) => [m.id, m]));
  return store.lockers.map((locker) => {
    const asg = locker.currentAssignment;
    const res = locker.currentReservation;
    let updatedAsg = asg;
    if (asg) {
      const m = memberMap.get(asg.memberId);
      if (m) {
        updatedAsg = {
          ...asg,
          memberName: m.fullName,
          memberPhone: m.phone,
          memberAvatarUrl: m.avatarUrl,
          memberGymMembershipStatus: m.membershipStatus,
          memberGymMembershipExpiresAt: m.membershipExpiresAt,
        };
      }
    }
    let updatedRes = res;
    if (res) {
      const m = memberMap.get(res.memberId);
      if (m) {
        updatedRes = {
          ...res,
          memberName: m.fullName,
          memberPhone: m.phone,
          memberAvatarUrl: m.avatarUrl,
          memberGymMembershipStatus: m.membershipStatus,
          memberGymMembershipExpiresAt: m.membershipExpiresAt,
        };
      }
    }
    return { ...locker, currentAssignment: updatedAsg, currentReservation: updatedRes };
  });
}

function okResponse(
  store: GymLockersStore,
  members: DeskMemberRecord[],
  locker: DeskLockerRecord,
  message: string,
  payment: DeskLockerPaymentRecord | null = null
): DeskLockerActionResult {
  const syncedLockers = syncMembersOnLockers(store, members);
  const syncedLocker = syncedLockers.find((l) => l.id === locker.id) ?? locker;
  return {
    ok: true,
    locker: syncedLocker,
    lockers: syncedLockers,
    assignmentHistory: [...store.assignmentHistory],
    paymentHistory: [...store.paymentHistory],
    payment,
    message,
  };
}

async function verifyPasswordIfCash(args: {
  paymentMethod: DeskLockerPaymentMethod;
  outcome: 'PAID' | 'PENDING' | 'FAILED';
  receptionistPassword?: string;
  verifyReceptionistPassword?: (password: string) => Promise<boolean>;
}): Promise<string | null> {
  if (args.paymentMethod !== 'CASH' || args.outcome !== 'PAID') return null;
  const pwd = args.receptionistPassword ?? '';
  if (!pwd.trim()) {
    return 'Enter your receptionist password to record this cash payment.';
  }
  if (args.verifyReceptionistPassword) {
    const valid = await args.verifyReceptionistPassword(pwd);
    if (!valid) return 'Incorrect receptionist password. Payment was not recorded.';
  }
  return null;
}

export async function getDeskLockersData(ctx: ServiceContext): Promise<DeskLockersPageData> {
  if (!isMockDataEnabled()) {
    throw new DeskLockersUnavailableError();
  }

  const { now, todayDate, gymId, gymName, branchId, branchName, receptionistName } =
    resolveContext(ctx);
  const membersDataset = createMockDeskMembersDataset({ gymId, gymName, referenceDate: now });
  const members = membersDataset.members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  return {
    generatedAt: now.toISOString(),
    todayDate,
    gym: { id: gymId, name: gymName },
    branch: { id: branchId, name: branchName },
    rentalPlans: MOCK_LOCKER_RENTAL_PLANS,
    members,
    lockers: syncMembersOnLockers(store, members),
    assignmentHistory: [...store.assignmentHistory],
    paymentHistory: [...store.paymentHistory],
    source: 'mock',
  };
}

export async function addDeskLocker(
  ctx: ServiceContext,
  input: AddDeskLockerInput
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, gymId, gymName, branchId, branchName, receptionistName } = resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  if (!isValidLockerNumber(input.lockerNumber)) {
    return {
      ok: false,
      message: 'Enter a valid locker number (1–16 letters, numbers, or hyphens, e.g. L-125).',
    };
  }
  const normalizedNumber = normalizeLockerNumber(input.lockerNumber);
  if (hasDuplicateLockerNumber(store.lockers, branchId, normalizedNumber)) {
    return {
      ok: false,
      message: `Locker ${normalizedNumber} already exists in ${branchName}.`,
    };
  }

  const section = input.section.trim() || 'Bay A · Main Floor';
  store.seq += 1;
  const created: DeskLockerRecord = {
    id: `lkr-custom-${gymId}-${store.seq}`,
    gymId,
    branchId,
    branchName,
    lockerNumber: normalizedNumber,
    section,
    size: input.size,
    status: 'AVAILABLE',
    maintenanceNote: null,
    currentAssignment: null,
    currentReservation: null,
    updatedAt: now.toISOString(),
  };

  store.lockers.push(created);
  return okResponse(
    store,
    members,
    created,
    `Added locker ${created.lockerNumber} to ${branchName}.`
  );
}

export async function updateDeskLocker(
  ctx: ServiceContext,
  input: UpdateDeskLockerInput
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, gymId, gymName, branchId, branchName, receptionistName } = resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  const locker = store.lockers.find((l) => l.id === input.lockerId && l.branchId === branchId);
  if (!locker) return { ok: false, message: 'Locker could not be found in this branch.' };

  if (!canEditLockerSetup(locker)) {
    return {
      ok: false,
      message:
        'Occupied or reserved lockers cannot be edited or marked available directly. Release or resolve the rental first.',
    };
  }

  if (!isValidLockerNumber(input.lockerNumber)) {
    return { ok: false, message: 'Enter a valid locker identification number.' };
  }
  const normalizedNumber = normalizeLockerNumber(input.lockerNumber);
  if (hasDuplicateLockerNumber(store.lockers, branchId, normalizedNumber, locker.id)) {
    return { ok: false, message: `Locker ${normalizedNumber} already exists in ${branchName}.` };
  }

  locker.lockerNumber = normalizedNumber;
  locker.section = input.section.trim() || locker.section;
  locker.size = input.size;
  locker.status = input.status;
  locker.maintenanceNote =
    input.status === 'UNAVAILABLE'
      ? input.maintenanceNote?.trim() || 'Marked unavailable for maintenance.'
      : null;
  locker.updatedAt = now.toISOString();

  return okResponse(
    store,
    members,
    locker,
    locker.status === 'UNAVAILABLE'
      ? `Locker ${locker.lockerNumber} marked unavailable for maintenance.`
      : `Updated locker ${locker.lockerNumber}.`
  );
}

export async function assignDeskLocker(
  ctx: ServiceContext,
  input: AssignDeskLockerInput & {
    verifyReceptionistPassword?: (password: string) => Promise<boolean>;
  }
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, todayDate, gymId, gymName, branchId, branchName, receptionistName } =
    resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  const idemKey = input.idempotencyKey?.trim();
  if (idemKey && store.idempotency.has(`assign:${idemKey}`)) {
    const existingLockerId = store.idempotency.get(`assign:${idemKey}`)!;
    const existingLocker = store.lockers.find((l) => l.id === existingLockerId) ?? store.lockers[0];
    return okResponse(store, members, existingLocker, 'Duplicate submission ignored.');
  }

  const locker = store.lockers.find((l) => l.id === input.lockerId && l.branchId === branchId);
  if (!locker) return { ok: false, message: 'Locker could not be found in this branch.' };
  if (locker.status !== 'AVAILABLE') {
    return { ok: false, message: `Locker ${locker.lockerNumber} is not available for assignment.` };
  }

  const member = members.find((m) => m.id === input.memberId);
  const memberErr = getLockerMemberEligibilityError(member);
  if (memberErr || !member) return { ok: false, message: memberErr ?? 'Select a valid member.' };

  const plan = MOCK_LOCKER_RENTAL_PLANS.find((p) => p.id === input.planId);
  if (!plan) return { ok: false, message: 'Select a valid locker rental duration.' };

  const outcome = input.paymentMethod === 'CASH' ? 'PAID' : (input.chapaOutcome ?? 'PAID');

  const pwdErr = await verifyPasswordIfCash({
    paymentMethod: input.paymentMethod,
    outcome,
    receptionistPassword: input.receptionistPassword,
    verifyReceptionistPassword: input.verifyReceptionistPassword,
  });
  if (pwdErr) return { ok: false, message: pwdErr };

  const amount = getPlanPriceForLockerSize(plan, locker.size);
  const startDate = todayDate;
  const expiresAt = calculateLockerPeriodEndDate(startDate, plan.durationMonths);
  const nowIso = now.toISOString();
  const prefix = gymPrefix(gymName);
  store.seq += 1;
  const paymentId = `lkr-pay-${store.seq}`;
  const ref =
    input.paymentMethod === 'CHAPA'
      ? `CHAPA-LKR-${randomInt(100000, 999999)}`
      : `CASH-LKR-${randomInt(100000, 999999)}`;

  if (outcome === 'FAILED') {
    const failedPayment: DeskLockerPaymentRecord = {
      id: paymentId,
      gymId,
      branchId,
      lockerId: locker.id,
      lockerNumber: locker.lockerNumber,
      assignmentId: null,
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      purpose: 'NEW_ASSIGNMENT',
      planId: plan.id,
      planName: plan.name,
      durationMonths: plan.durationMonths,
      amount,
      currency: 'ETB',
      paymentMethod: input.paymentMethod,
      paymentStatus: 'FAILED',
      reference: ref,
      receiptNumber: null,
      recordedBy: receptionistName,
      failureReason: 'Chapa payment failed or was declined. Locker remains Available.',
      createdAt: nowIso,
      paidAt: null,
    };
    store.paymentHistory.unshift(failedPayment);
    return {
      ok: false,
      message: 'Payment failed or was declined. Locker remains Available.',
    };
  }

  if (outcome === 'PENDING') {
    const reservedUntil = new Date(now.getTime() + 30 * 60_000).toISOString();
    const pendingPayment: DeskLockerPaymentRecord = {
      id: paymentId,
      gymId,
      branchId,
      lockerId: locker.id,
      lockerNumber: locker.lockerNumber,
      assignmentId: null,
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      purpose: 'NEW_ASSIGNMENT',
      planId: plan.id,
      planName: plan.name,
      durationMonths: plan.durationMonths,
      amount,
      currency: 'ETB',
      paymentMethod: 'CHAPA',
      paymentStatus: 'PENDING',
      reference: ref,
      receiptNumber: null,
      recordedBy: receptionistName,
      failureReason: null,
      createdAt: nowIso,
      paidAt: null,
    };
    store.paymentHistory.unshift(pendingPayment);
    store.seq += 1;
    locker.status = 'RESERVED';
    locker.currentReservation = {
      id: `lkr-res-${store.seq}`,
      gymId,
      branchId,
      lockerId: locker.id,
      lockerNumber: locker.lockerNumber,
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      memberPhone: member.phone,
      memberAvatarUrl: member.avatarUrl,
      memberGymMembershipStatus: member.membershipStatus,
      memberGymMembershipExpiresAt: member.membershipExpiresAt,
      planId: plan.id,
      planName: plan.name,
      lockerSize: locker.size,
      amount,
      currency: 'ETB',
      startDate,
      expiresAt,
      reservedAt: nowIso,
      reservedUntil,
      paymentId,
      paymentStatus: 'PENDING',
      paymentMethod: 'CHAPA',
      reference: ref,
    };
    locker.updatedAt = nowIso;
    if (idemKey) store.idempotency.set(`assign:${idemKey}`, locker.id);

    return okResponse(
      store,
      members,
      locker,
      `Locker ${locker.lockerNumber} temporarily Reserved pending Chapa payment confirmation.`,
      pendingPayment
    );
  }

  // Confirmed PAID -> Occupied
  store.receiptCounter += 1;
  store.seq += 1;
  const assignmentId = `lkr-asg-${store.seq}`;
  const receiptNumber = `${prefix}-LKR-${store.receiptCounter}`;

  const paidPayment: DeskLockerPaymentRecord = {
    id: paymentId,
    gymId,
    branchId,
    lockerId: locker.id,
    lockerNumber: locker.lockerNumber,
    assignmentId,
    memberId: member.id,
    memberName: member.fullName,
    memberCode: member.memberCode,
    purpose: 'NEW_ASSIGNMENT',
    planId: plan.id,
    planName: plan.name,
    durationMonths: plan.durationMonths,
    amount,
    currency: 'ETB',
    paymentMethod: input.paymentMethod,
    paymentStatus: 'PAID',
    reference: ref,
    receiptNumber,
    recordedBy: receptionistName,
    failureReason: null,
    createdAt: nowIso,
    paidAt: nowIso,
  };

  const assignment: DeskLockerAssignmentRecord = {
    id: assignmentId,
    gymId,
    branchId,
    branchName,
    lockerId: locker.id,
    lockerNumber: locker.lockerNumber,
    memberId: member.id,
    memberName: member.fullName,
    memberCode: member.memberCode,
    memberPhone: member.phone,
    memberAvatarUrl: member.avatarUrl,
    memberGymMembershipStatus: member.membershipStatus,
    memberGymMembershipExpiresAt: member.membershipExpiresAt,
    planId: plan.id,
    planName: plan.name,
    lockerSize: locker.size,
    rentalPrice: amount,
    currency: 'ETB',
    startDate,
    expiresAt,
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    latestPaymentId: paymentId,
    releasedAt: null,
    releaseReason: null,
    movedToLockerId: null,
    movedToLockerNumber: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.paymentHistory.unshift(paidPayment);
  store.assignmentHistory.unshift(assignment);
  locker.status = 'OCCUPIED';
  locker.currentAssignment = assignment;
  locker.currentReservation = null;
  locker.updatedAt = nowIso;
  if (idemKey) store.idempotency.set(`assign:${idemKey}`, locker.id);

  return okResponse(
    store,
    members,
    locker,
    `Assigned locker ${locker.lockerNumber} to ${member.fullName} (Receipt #${receiptNumber}).`,
    paidPayment
  );
}

export async function completeReservedLocker(
  ctx: ServiceContext,
  input: CompleteReservedLockerInput & {
    verifyReceptionistPassword?: (password: string) => Promise<boolean>;
  }
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, gymId, gymName, branchId, branchName, receptionistName } = resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  const locker = store.lockers.find((l) => l.id === input.lockerId && l.branchId === branchId);
  if (!locker || locker.status !== 'RESERVED' || !locker.currentReservation) {
    return { ok: false, message: 'No active reservation found for this locker.' };
  }

  const res = locker.currentReservation;
  const existingPay = store.paymentHistory.find((p) => p.id === res.paymentId) ?? null;
  const nowIso = now.toISOString();

  if (input.action === 'FAIL_OR_CANCEL' || input.action === 'RELEASE_EXPIRED') {
    if (existingPay && existingPay.paymentStatus === 'PENDING') {
      existingPay.paymentStatus = input.action === 'RELEASE_EXPIRED' ? 'CANCELLED' : 'FAILED';
      existingPay.failureReason =
        input.action === 'RELEASE_EXPIRED'
          ? 'Reservation expired before payment confirmation.'
          : 'Reservation cancelled before payment confirmation.';
    }
    locker.status = 'AVAILABLE';
    locker.currentReservation = null;
    locker.updatedAt = nowIso;
    return okResponse(
      store,
      members,
      locker,
      `Released reservation on locker ${locker.lockerNumber}; locker is now Available.`
    );
  }

  // CONFIRM_PAID -> promote Reserved to Occupied
  const member = members.find((m) => m.id === res.memberId);
  const memberErr = getLockerMemberEligibilityError(member);
  if (memberErr || !member) return { ok: false, message: memberErr ?? 'Member is not eligible.' };

  const method = input.paymentMethod ?? res.paymentMethod;
  const pwdErr = await verifyPasswordIfCash({
    paymentMethod: method,
    outcome: 'PAID',
    receptionistPassword: input.receptionistPassword,
    verifyReceptionistPassword: input.verifyReceptionistPassword,
  });
  if (pwdErr) return { ok: false, message: pwdErr };

  const prefix = gymPrefix(gymName);
  store.receiptCounter += 1;
  store.seq += 1;
  const assignmentId = `lkr-asg-${store.seq}`;
  const receiptNumber = `${prefix}-LKR-${store.receiptCounter}`;

  let confirmedPayment: DeskLockerPaymentRecord;
  if (existingPay) {
    existingPay.paymentMethod = method;
    existingPay.paymentStatus = 'PAID';
    existingPay.assignmentId = assignmentId;
    existingPay.receiptNumber = receiptNumber;
    existingPay.recordedBy = receptionistName;
    existingPay.paidAt = nowIso;
    confirmedPayment = existingPay;
  } else {
    confirmedPayment = {
      id: res.paymentId,
      gymId,
      branchId,
      lockerId: locker.id,
      lockerNumber: locker.lockerNumber,
      assignmentId,
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      purpose: 'NEW_ASSIGNMENT',
      planId: res.planId,
      planName: res.planName,
      durationMonths:
        MOCK_LOCKER_RENTAL_PLANS.find((p) => p.id === res.planId)?.durationMonths ?? 1,
      amount: res.amount,
      currency: 'ETB',
      paymentMethod: method,
      paymentStatus: 'PAID',
      reference: res.reference,
      receiptNumber,
      recordedBy: receptionistName,
      failureReason: null,
      createdAt: res.reservedAt,
      paidAt: nowIso,
    };
    store.paymentHistory.unshift(confirmedPayment);
  }

  const assignment: DeskLockerAssignmentRecord = {
    id: assignmentId,
    gymId,
    branchId,
    branchName,
    lockerId: locker.id,
    lockerNumber: locker.lockerNumber,
    memberId: member.id,
    memberName: member.fullName,
    memberCode: member.memberCode,
    memberPhone: member.phone,
    memberAvatarUrl: member.avatarUrl,
    memberGymMembershipStatus: member.membershipStatus,
    memberGymMembershipExpiresAt: member.membershipExpiresAt,
    planId: res.planId,
    planName: res.planName,
    lockerSize: res.lockerSize,
    rentalPrice: res.amount,
    currency: 'ETB',
    startDate: res.startDate,
    expiresAt: res.expiresAt,
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    latestPaymentId: confirmedPayment.id,
    releasedAt: null,
    releaseReason: null,
    movedToLockerId: null,
    movedToLockerNumber: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.assignmentHistory.unshift(assignment);
  locker.status = 'OCCUPIED';
  locker.currentReservation = null;
  locker.currentAssignment = assignment;
  locker.updatedAt = nowIso;

  return okResponse(
    store,
    members,
    locker,
    `Payment confirmed for locker ${locker.lockerNumber}; locker is now Occupied (Receipt #${receiptNumber}).`,
    confirmedPayment
  );
}

export async function changeDeskLocker(
  ctx: ServiceContext,
  input: ChangeDeskLockerInput & {
    verifyReceptionistPassword?: (password: string) => Promise<boolean>;
  }
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, gymId, gymName, branchId, branchName, receptionistName } = resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  if (input.fromLockerId === input.toLockerId) {
    return { ok: false, message: 'Select a different replacement locker.' };
  }

  const fromLocker = store.lockers.find(
    (l) => l.id === input.fromLockerId && l.branchId === branchId
  );
  const toLocker = store.lockers.find((l) => l.id === input.toLockerId && l.branchId === branchId);

  if (!fromLocker || fromLocker.status !== 'OCCUPIED' || !fromLocker.currentAssignment) {
    return { ok: false, message: 'Current locker must be Occupied before transferring.' };
  }
  if (!toLocker || toLocker.status !== 'AVAILABLE') {
    return { ok: false, message: 'Selected replacement locker is no longer Available.' };
  }

  const oldAsg = fromLocker.currentAssignment;
  const plan = MOCK_LOCKER_RENTAL_PLANS.find((p) => p.id === oldAsg.planId);
  const priceDiff = calculateLockerChangeDifference({
    fromSize: fromLocker.size,
    toSize: toLocker.size,
    plan,
  });

  const nowIso = now.toISOString();
  let upgradePayment: DeskLockerPaymentRecord | null = null;

  if (priceDiff > 0) {
    const method = input.paymentMethod ?? 'CASH';
    const outcome = method === 'CASH' ? 'PAID' : (input.chapaOutcome ?? 'PAID');
    if (outcome === 'FAILED') {
      return {
        ok: false,
        message: 'Upgrade payment failed. Original locker assignment remains unchanged.',
      };
    }

    const pwdErr = await verifyPasswordIfCash({
      paymentMethod: method,
      outcome: 'PAID',
      receptionistPassword: input.receptionistPassword,
      verifyReceptionistPassword: input.verifyReceptionistPassword,
    });
    if (pwdErr) return { ok: false, message: pwdErr };

    const prefix = gymPrefix(gymName);
    store.seq += 1;
    store.receiptCounter += 1;
    const receiptNumber = `${prefix}-LKR-${store.receiptCounter}`;
    upgradePayment = {
      id: `lkr-pay-${store.seq}`,
      gymId,
      branchId,
      lockerId: toLocker.id,
      lockerNumber: toLocker.lockerNumber,
      assignmentId: null,
      memberId: oldAsg.memberId,
      memberName: oldAsg.memberName,
      memberCode: oldAsg.memberCode,
      purpose: 'LOCKER_CHANGE_UPGRADE',
      planId: oldAsg.planId,
      planName: `${oldAsg.planName} (Standard → Large Upgrade)`,
      durationMonths: plan?.durationMonths ?? 1,
      amount: priceDiff,
      currency: 'ETB',
      paymentMethod: method,
      paymentStatus: 'PAID',
      reference:
        method === 'CHAPA'
          ? `CHAPA-UPG-${randomInt(100000, 999999)}`
          : `CASH-UPG-${randomInt(100000, 999999)}`,
      receiptNumber,
      recordedBy: receptionistName,
      failureReason: null,
      createdAt: nowIso,
      paidAt: nowIso,
    };
    store.paymentHistory.unshift(upgradePayment);
  }

  // Complete new assignment FIRST, then release the previous locker cleanly
  store.seq += 1;
  const newAsgId = `lkr-asg-${store.seq}`;
  if (upgradePayment) {
    upgradePayment.assignmentId = newAsgId;
  }

  const newAsg: DeskLockerAssignmentRecord = {
    ...oldAsg,
    id: newAsgId,
    lockerId: toLocker.id,
    lockerNumber: toLocker.lockerNumber,
    lockerSize: toLocker.size,
    rentalPrice:
      priceDiff > 0 && plan ? getPlanPriceForLockerSize(plan, toLocker.size) : oldAsg.rentalPrice,
    latestPaymentId: upgradePayment?.id ?? oldAsg.latestPaymentId,
    updatedAt: nowIso,
  };

  toLocker.status = 'OCCUPIED';
  toLocker.currentAssignment = newAsg;
  toLocker.updatedAt = nowIso;
  store.assignmentHistory.unshift(newAsg);

  // Preserve original assignment history entry and release previous locker
  oldAsg.status = 'MOVED';
  oldAsg.movedToLockerId = toLocker.id;
  oldAsg.movedToLockerNumber = toLocker.lockerNumber;
  oldAsg.releasedAt = nowIso;
  oldAsg.updatedAt = nowIso;
  fromLocker.status = 'AVAILABLE';
  fromLocker.currentAssignment = null;
  fromLocker.updatedAt = nowIso;

  return okResponse(
    store,
    members,
    toLocker,
    `Moved ${oldAsg.memberName} from ${fromLocker.lockerNumber} to ${toLocker.lockerNumber}.`,
    upgradePayment
  );
}

export async function renewDeskLocker(
  ctx: ServiceContext,
  input: RenewDeskLockerInput & {
    verifyReceptionistPassword?: (password: string) => Promise<boolean>;
  }
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, todayDate, gymId, gymName, branchId, branchName, receptionistName } =
    resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  const locker = store.lockers.find((l) => l.id === input.lockerId && l.branchId === branchId);
  if (!locker || locker.status !== 'OCCUPIED' || !locker.currentAssignment) {
    return { ok: false, message: 'Only Occupied lockers can have their rental renewed.' };
  }

  const plan = MOCK_LOCKER_RENTAL_PLANS.find((p) => p.id === input.planId);
  if (!plan) return { ok: false, message: 'Select a valid locker rental plan.' };

  const outcome = input.paymentMethod === 'CASH' ? 'PAID' : (input.chapaOutcome ?? 'PAID');
  const pwdErr = await verifyPasswordIfCash({
    paymentMethod: input.paymentMethod,
    outcome,
    receptionistPassword: input.receptionistPassword,
    verifyReceptionistPassword: input.verifyReceptionistPassword,
  });
  if (pwdErr) return { ok: false, message: pwdErr };

  const asg = locker.currentAssignment;
  const amount = getPlanPriceForLockerSize(plan, locker.size);
  const nowIso = now.toISOString();
  store.seq += 1;
  const paymentId = `lkr-pay-${store.seq}`;
  const ref =
    input.paymentMethod === 'CHAPA'
      ? `CHAPA-RNW-${randomInt(100000, 999999)}`
      : `CASH-RNW-${randomInt(100000, 999999)}`;

  if (outcome === 'FAILED') {
    store.paymentHistory.unshift({
      id: paymentId,
      gymId,
      branchId,
      lockerId: locker.id,
      lockerNumber: locker.lockerNumber,
      assignmentId: asg.id,
      memberId: asg.memberId,
      memberName: asg.memberName,
      memberCode: asg.memberCode,
      purpose: 'RENEWAL',
      planId: plan.id,
      planName: plan.name,
      durationMonths: plan.durationMonths,
      amount,
      currency: 'ETB',
      paymentMethod: input.paymentMethod,
      paymentStatus: 'FAILED',
      reference: ref,
      receiptNumber: null,
      recordedBy: receptionistName,
      failureReason: 'Chapa renewal payment failed. Locker expiry was not extended.',
      createdAt: nowIso,
      paidAt: null,
    });
    return {
      ok: false,
      message: 'Renewal payment failed. Locker rental expiry was not modified.',
    };
  }

  const { newExpiresAt } = calculateLockerRenewalDates({
    currentExpiresAt: asg.expiresAt,
    durationMonths: plan.durationMonths,
    todayDate,
  });

  const prefix = gymPrefix(gymName);
  store.receiptCounter += 1;
  const receiptNumber = `${prefix}-LKR-${store.receiptCounter}`;

  const renewalPayment: DeskLockerPaymentRecord = {
    id: paymentId,
    gymId,
    branchId,
    lockerId: locker.id,
    lockerNumber: locker.lockerNumber,
    assignmentId: asg.id,
    memberId: asg.memberId,
    memberName: asg.memberName,
    memberCode: asg.memberCode,
    purpose: 'RENEWAL',
    planId: plan.id,
    planName: plan.name,
    durationMonths: plan.durationMonths,
    amount,
    currency: 'ETB',
    paymentMethod: input.paymentMethod,
    paymentStatus: 'PAID',
    reference: ref,
    receiptNumber,
    recordedBy: receptionistName,
    failureReason: null,
    createdAt: nowIso,
    paidAt: nowIso,
  };

  store.paymentHistory.unshift(renewalPayment);
  // IMPORTANT: Renews ONLY the locker rental; never alters gym membership dates/status.
  asg.planId = plan.id;
  asg.planName = plan.name;
  asg.rentalPrice = amount;
  asg.expiresAt = newExpiresAt;
  asg.latestPaymentId = paymentId;
  asg.updatedAt = nowIso;
  locker.updatedAt = nowIso;

  return okResponse(
    store,
    members,
    locker,
    `Renewed locker ${locker.lockerNumber} until ${newExpiresAt} (Receipt #${receiptNumber}).`,
    renewalPayment
  );
}

export async function releaseDeskLocker(
  ctx: ServiceContext,
  input: ReleaseDeskLockerInput
): Promise<DeskLockerActionResult> {
  if (!isMockDataEnabled()) throw new DeskLockersUnavailableError();

  const { now, todayDate, gymId, gymName, branchId, branchName, receptionistName } =
    resolveContext(ctx);
  const members = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === gymId);
  const store = getOrSeedGymLockersStore({
    gymId,
    gymName,
    branchId,
    branchName,
    receptionistName,
    referenceDate: now,
  });

  const locker = store.lockers.find((l) => l.id === input.lockerId && l.branchId === branchId);
  if (!locker || locker.status !== 'OCCUPIED' || !locker.currentAssignment) {
    return { ok: false, message: 'Only Occupied lockers can be released.' };
  }

  const asg = locker.currentAssignment;
  const check = canReleaseOccupiedLocker(asg, todayDate, input.earlyReleaseReason);
  if (!check.allowed) {
    return { ok: false, message: check.message };
  }

  const nowIso = now.toISOString();
  asg.status = 'RELEASED';
  asg.releasedAt = nowIso;
  asg.releaseReason = check.isEarlyRelease
    ? `Early release: ${input.earlyReleaseReason!.trim()}`
    : 'Released after locker rental ended.';
  asg.updatedAt = nowIso;

  locker.status = 'AVAILABLE';
  locker.currentAssignment = null;
  locker.updatedAt = nowIso;

  return okResponse(
    store,
    members,
    locker,
    `Released locker ${locker.lockerNumber}; locker is now Available.`
  );
}
