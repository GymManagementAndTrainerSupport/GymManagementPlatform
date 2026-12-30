// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Locker Management endpoints are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via desk-lockers.service.ts.
import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import { addDaysIso } from '@/shared/utils/calendar-week';
import { calculateLockerPeriodEndDate } from '../lib/desk-lockers-rules';
import type {
  DeskLockerAssignmentRecord,
  DeskLockerPaymentRecord,
  DeskLockerRecord,
  DeskLockerRentalPlan,
  DeskLockerSize,
} from '../types/desk-lockers.types';

export type GymLockersStore = {
  gymId: string;
  gymName: string;
  branchId: string;
  branchName: string;
  lockers: DeskLockerRecord[];
  assignmentHistory: DeskLockerAssignmentRecord[];
  paymentHistory: DeskLockerPaymentRecord[];
  idempotency: Map<string, string>;
  seq: number;
  receiptCounter: number;
};

const lockerStores: Map<string, GymLockersStore> = ((
  globalThis as { __mockDeskLockersStores?: Map<string, GymLockersStore> }
).__mockDeskLockersStores ??= new Map());

export const MOCK_LOCKER_RENTAL_PLANS: DeskLockerRentalPlan[] = [
  {
    id: 'lkr-plan-monthly',
    name: 'Monthly Locker',
    period: 'MONTHLY',
    durationMonths: 1,
    priceStandard: 400,
    priceLarge: 550,
    currency: 'ETB',
  },
  {
    id: 'lkr-plan-quarterly',
    name: 'Quarterly Locker (3 Months)',
    period: 'QUARTERLY',
    durationMonths: 3,
    priceStandard: 1050,
    priceLarge: 1450,
    currency: 'ETB',
  },
  {
    id: 'lkr-plan-yearly',
    name: 'Annual Locker (12 Months)',
    period: 'YEARLY',
    durationMonths: 12,
    priceStandard: 3600,
    priceLarge: 4900,
    currency: 'ETB',
  },
];

function gymCodePrefix(gymName: string): string {
  const initials = gymName
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
  return initials.padEnd(3, 'X');
}

function seedGymLockers(args: {
  gymId: string;
  gymName: string;
  branchId: string;
  branchName: string;
  receptionistName: string;
  referenceDate: Date;
}): GymLockersStore {
  const now = args.referenceDate;
  const nowIso = now.toISOString();
  const todayIso = nowIso.slice(0, 10);
  const prefix = gymCodePrefix(args.gymName);

  const members = createMockDeskMembersDataset({
    gymId: args.gymId,
    gymName: args.gymName,
    referenceDate: now,
  }).members.filter((m) => m.gymId === args.gymId);

  const byMember = (id: string) => members.find((m) => m.id === id) ?? members[0];
  const plans = MOCK_LOCKER_RENTAL_PLANS;

  const totalCount = args.gymId === 'mock-gym-b' ? 12 : 24;
  const numberPrefix = args.gymId === 'mock-gym-b' ? 'B-' : 'L-';
  const startNum = args.gymId === 'mock-gym-b' ? 201 : 101;

  const lockers: DeskLockerRecord[] = Array.from({ length: totalCount }, (_, index) => {
    const num = startNum + index;
    const isLarge = index % 4 === 3;
    const size: DeskLockerSize = isLarge ? 'LARGE' : 'STANDARD';
    const section =
      index < Math.ceil(totalCount / 2) ? 'Bay A · Main Floor' : 'Bay B · Changing Wing';
    return {
      id: `lkr-${args.gymId}-${num}`,
      gymId: args.gymId,
      branchId: args.branchId,
      branchName: args.branchName,
      lockerNumber: `${numberPrefix}${num}`,
      section,
      size,
      status: 'AVAILABLE',
      maintenanceNote: null,
      currentAssignment: null,
      currentReservation: null,
      updatedAt: nowIso,
    };
  });

  const assignmentHistory: DeskLockerAssignmentRecord[] = [];
  const paymentHistory: DeskLockerPaymentRecord[] = [];
  let seq = 100;
  let receiptCounter = 3100;

  const seedOccupied = (opts: {
    lockerIndex: number;
    memberId: string;
    planIndex: number;
    startOffsetDays: number;
    customExpiresOffsetDays?: number;
    method: 'CASH' | 'CHAPA';
  }) => {
    const locker = lockers[opts.lockerIndex];
    const member = byMember(opts.memberId);
    const plan = plans[opts.planIndex];
    if (!locker || !member || !plan) return;

    seq += 1;
    receiptCounter += 1;
    const amount = locker.size === 'LARGE' ? plan.priceLarge : plan.priceStandard;
    const startDate = addDaysIso(todayIso, opts.startOffsetDays);
    const expiresAt =
      opts.customExpiresOffsetDays !== undefined
        ? addDaysIso(todayIso, opts.customExpiresOffsetDays)
        : calculateLockerPeriodEndDate(startDate, plan.durationMonths);
    const paymentId = `lkr-pay-${seq}`;
    const assignmentId = `lkr-asg-${seq}`;
    const createdAt = `${startDate}T09:15:00.000Z`;
    const receiptNumber = `${prefix}-LKR-${receiptCounter}`;

    const payment: DeskLockerPaymentRecord = {
      id: paymentId,
      gymId: args.gymId,
      branchId: args.branchId,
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
      paymentMethod: opts.method,
      paymentStatus: 'PAID',
      reference:
        opts.method === 'CHAPA' ? `CHAPA-LKR-${receiptCounter}` : `CASH-LKR-${receiptCounter}`,
      receiptNumber,
      recordedBy: args.receptionistName,
      failureReason: null,
      createdAt,
      paidAt: createdAt,
    };

    const assignment: DeskLockerAssignmentRecord = {
      id: assignmentId,
      gymId: args.gymId,
      branchId: args.branchId,
      branchName: args.branchName,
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
      createdAt,
      updatedAt: createdAt,
    };

    locker.status = 'OCCUPIED';
    locker.currentAssignment = assignment;
    paymentHistory.unshift(payment);
    assignmentHistory.unshift(assignment);
  };

  const seedReserved = (opts: {
    lockerIndex: number;
    memberId: string;
    planIndex: number;
    reservedUntilOffsetMins: number;
  }) => {
    const locker = lockers[opts.lockerIndex];
    const member = byMember(opts.memberId);
    const plan = plans[opts.planIndex];
    if (!locker || !member || !plan) return;

    seq += 1;
    const amount = locker.size === 'LARGE' ? plan.priceLarge : plan.priceStandard;
    const paymentId = `lkr-pay-${seq}`;
    const startDate = todayIso;
    const expiresAt = calculateLockerPeriodEndDate(startDate, plan.durationMonths);
    const reservedAt = new Date(now.getTime() - 5 * 60_000).toISOString();
    const reservedUntil = new Date(
      now.getTime() + opts.reservedUntilOffsetMins * 60_000
    ).toISOString();
    const reference = `CHAPA-RES-${seq}`;

    const payment: DeskLockerPaymentRecord = {
      id: paymentId,
      gymId: args.gymId,
      branchId: args.branchId,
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
      reference,
      receiptNumber: null,
      recordedBy: args.receptionistName,
      failureReason: null,
      createdAt: reservedAt,
      paidAt: null,
    };

    locker.status = 'RESERVED';
    locker.currentReservation = {
      id: `lkr-res-${seq}`,
      gymId: args.gymId,
      branchId: args.branchId,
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
      reservedAt,
      reservedUntil,
      paymentId,
      paymentStatus: 'PENDING',
      paymentMethod: 'CHAPA',
      reference,
    };
    paymentHistory.unshift(payment);
  };

  if (args.gymId === 'mock-gym-b') {
    seedOccupied({
      lockerIndex: 0,
      memberId: 'desk-mem-b1',
      planIndex: 0,
      startOffsetDays: -6,
      method: 'CASH',
    });
  } else {
    // Active gym membership + active locker rental
    seedOccupied({
      lockerIndex: 0,
      memberId: 'desk-mem-1',
      planIndex: 0,
      startOffsetDays: -12,
      method: 'CASH',
    });
    // EXPIRED gym membership (-8d), ACTIVE locker rental (+20d): MUST stay Occupied until locker rental ends
    seedOccupied({
      lockerIndex: 1,
      memberId: 'desk-mem-6',
      planIndex: 0,
      startOffsetDays: -10,
      customExpiresOffsetDays: 20,
      method: 'CASH',
    });
    // Active gym membership, LARGE quarterly locker
    seedOccupied({
      lockerIndex: 3,
      memberId: 'desk-mem-5',
      planIndex: 1,
      startOffsetDays: -25,
      method: 'CHAPA',
    });
    // ACTIVE gym membership, EXPIRED locker rental (-3d): flagged for Renew or Release
    seedOccupied({
      lockerIndex: 4,
      memberId: 'desk-mem-9',
      planIndex: 0,
      startOffsetDays: -34,
      customExpiresOffsetDays: -3,
      method: 'CASH',
    });
    // Active yearly locker
    seedOccupied({
      lockerIndex: 6,
      memberId: 'desk-mem-7',
      planIndex: 2,
      startOffsetDays: -40,
      method: 'CHAPA',
    });
    // Reserved pending Chapa checkout (expires in 25 min)
    seedReserved({
      lockerIndex: 7,
      memberId: 'desk-mem-12',
      planIndex: 0,
      reservedUntilOffsetMins: 25,
    });
    // Reserved pending Chapa whose window already expired (-10 min)
    seedReserved({
      lockerIndex: 11,
      memberId: 'desk-mem-3',
      planIndex: 1,
      reservedUntilOffsetMins: -10,
    });
    // Maintenance unavailable locker
    lockers[17].status = 'UNAVAILABLE';
    lockers[17].maintenanceNote = 'Key cylinder replacement scheduled.';
  }

  return {
    gymId: args.gymId,
    gymName: args.gymName,
    branchId: args.branchId,
    branchName: args.branchName,
    lockers,
    assignmentHistory,
    paymentHistory,
    idempotency: new Map(),
    seq,
    receiptCounter,
  };
}

export function getOrSeedGymLockersStore(args: {
  gymId: string;
  gymName: string;
  branchId: string;
  branchName: string;
  receptionistName: string;
  referenceDate?: Date;
}): GymLockersStore {
  const key = `${args.gymId}:${args.branchId}`;
  const existing = lockerStores.get(key);
  if (existing) return existing;

  const seeded = seedGymLockers({
    ...args,
    referenceDate: args.referenceDate ?? new Date(),
  });
  lockerStores.set(key, seeded);
  return seeded;
}

export function resetMockDeskLockersForTest(): void {
  lockerStores.clear();
}
