import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import { addDaysIso } from '@/shared/utils/calendar-week';
import type {
  DeskLockerAssignmentRecord,
  DeskLockerFilter,
  DeskLockerRecord,
  DeskLockerRentalPlan,
  DeskLockerReservationRecord,
  DeskLockerSize,
} from '../types/desk-lockers.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOCKER_NUMBER_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,15}$/;

export const DESK_LOCKER_SIZE_LABELS: Record<DeskLockerSize, string> = {
  STANDARD: 'Standard',
  LARGE: 'Large',
};

export function normalizeLockerNumber(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '-');
}

export function isValidLockerNumber(raw: string): boolean {
  const normalized = normalizeLockerNumber(raw);
  return LOCKER_NUMBER_RE.test(normalized);
}

export function hasDuplicateLockerNumber(
  lockers: DeskLockerRecord[],
  branchId: string,
  lockerNumber: string,
  excludeLockerId?: string
): boolean {
  const target = normalizeLockerNumber(lockerNumber);
  return lockers.some(
    (l) =>
      l.branchId === branchId &&
      l.id !== excludeLockerId &&
      normalizeLockerNumber(l.lockerNumber) === target
  );
}

export function isMemberEligibleForNewLocker(
  member: Pick<DeskMemberRecord, 'accountStatus' | 'membershipStatus'> | undefined | null
): boolean {
  if (!member) return false;
  if (member.accountStatus === 'DEACTIVATED') return false;
  return member.membershipStatus === 'ACTIVE' || member.membershipStatus === 'EXPIRING_SOON';
}

export function getLockerMemberEligibilityError(
  member:
    Pick<DeskMemberRecord, 'fullName' | 'accountStatus' | 'membershipStatus'> | undefined | null
): string | null {
  if (!member) return 'Select a registered gym member.';
  if (member.accountStatus === 'DEACTIVATED') {
    return `${member.fullName}'s account is deactivated and cannot be assigned a locker.`;
  }
  if (!isMemberEligibleForNewLocker(member)) {
    return `${member.fullName} does not have an active gym membership (${member.membershipStatus.replace('_', ' ').toLowerCase()}) and cannot receive a new locker assignment.`;
  }
  return null;
}

export function getPlanPriceForLockerSize(
  plan: Pick<DeskLockerRentalPlan, 'priceStandard' | 'priceLarge'>,
  size: DeskLockerSize
): number {
  return size === 'LARGE' ? plan.priceLarge : plan.priceStandard;
}

export function calculateLockerPeriodEndDate(startDateIso: string, durationMonths: number): string {
  if (!ISO_DATE_RE.test(startDateIso) || durationMonths < 1) return startDateIso;
  const [yStr, mStr, dStr] = startDateIso.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const day = Number(dStr);

  const targetMonthLastDay = new Date(
    Date.UTC(year, monthIndex + durationMonths + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, targetMonthLastDay);
  const end = new Date(Date.UTC(year, monthIndex + durationMonths, clampedDay));
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
}

/**
 * Computes independent locker rental renewal start & expiry dates.
 * Active rentals extend smoothly from `currentExpiresAt + 1 day` so paid days are preserved.
 * Expired rentals restart from `todayDate`.
 */
export function calculateLockerRenewalDates(args: {
  currentExpiresAt: string;
  durationMonths: number;
  todayDate: string;
}): { startDate: string; newExpiresAt: string } {
  const startDate =
    args.currentExpiresAt >= args.todayDate ? addDaysIso(args.currentExpiresAt, 1) : args.todayDate;
  const newExpiresAt = calculateLockerPeriodEndDate(startDate, args.durationMonths);
  return { startDate, newExpiresAt };
}

export function calculateLockerChangeDifference(args: {
  fromSize: DeskLockerSize;
  toSize: DeskLockerSize;
  plan: Pick<DeskLockerRentalPlan, 'priceStandard' | 'priceLarge'> | undefined;
}): number {
  if (args.fromSize === args.toSize) return 0;
  if (!args.plan) return 0;
  if (args.fromSize === 'STANDARD' && args.toSize === 'LARGE') {
    return Math.max(0, args.plan.priceLarge - args.plan.priceStandard);
  }
  return 0;
}

export function isLockerRentalExpired(
  assignment: Pick<DeskLockerAssignmentRecord, 'expiresAt'> | undefined | null,
  todayDate: string
): boolean {
  if (!assignment) return false;
  return assignment.expiresAt < todayDate;
}

export function isReservationExpired(
  reservation: Pick<DeskLockerReservationRecord, 'reservedUntil'> | undefined | null,
  now: Date = new Date()
): boolean {
  if (!reservation) return false;
  const ts = Date.parse(reservation.reservedUntil);
  return !Number.isNaN(ts) && ts <= now.getTime();
}

export function canReleaseOccupiedLocker(
  assignment: DeskLockerAssignmentRecord,
  todayDate: string,
  earlyReleaseReason?: string
): { allowed: true; isEarlyRelease: boolean } | { allowed: false; message: string } {
  if (isLockerRentalExpired(assignment, todayDate)) {
    return { allowed: true, isEarlyRelease: false };
  }
  const trimmed = earlyReleaseReason?.trim() ?? '';
  if (trimmed.length < 3) {
    return {
      allowed: false,
      message:
        'Locker rental is still active. Provide an early-release reason (at least 3 characters) to release it early.',
    };
  }
  return { allowed: true, isEarlyRelease: true };
}

export function canEditLockerSetup(locker: Pick<DeskLockerRecord, 'status'>): boolean {
  return locker.status === 'AVAILABLE' || locker.status === 'UNAVAILABLE';
}

export function filterLockers(
  lockers: DeskLockerRecord[],
  filter: DeskLockerFilter,
  search: string
): DeskLockerRecord[] {
  const q = search.trim().toLowerCase();
  return lockers.filter((locker) => {
    if (filter !== 'ALL' && locker.status !== filter) return false;
    if (!q) return true;
    const assignment = locker.currentAssignment;
    const reservation = locker.currentReservation;
    return (
      locker.lockerNumber.toLowerCase().includes(q) ||
      locker.section.toLowerCase().includes(q) ||
      (assignment?.memberName.toLowerCase().includes(q) ?? false) ||
      (assignment?.memberCode.toLowerCase().includes(q) ?? false) ||
      (reservation?.memberName.toLowerCase().includes(q) ?? false) ||
      (reservation?.memberCode.toLowerCase().includes(q) ?? false)
    );
  });
}

export function countLockersByFilter(
  lockers: DeskLockerRecord[]
): Record<DeskLockerFilter, number> & { unavailable: number } {
  const counts: Record<DeskLockerFilter, number> & { unavailable: number } = {
    ALL: lockers.length,
    AVAILABLE: 0,
    OCCUPIED: 0,
    RESERVED: 0,
    unavailable: 0,
  };
  for (const locker of lockers) {
    if (locker.status === 'AVAILABLE') counts.AVAILABLE += 1;
    else if (locker.status === 'OCCUPIED') counts.OCCUPIED += 1;
    else if (locker.status === 'RESERVED') counts.RESERVED += 1;
    else counts.unavailable += 1;
  }
  return counts;
}
