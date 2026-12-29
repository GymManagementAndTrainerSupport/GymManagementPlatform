import type { DeskBranchOption, DeskMemberRecord, DeskPlanOption } from '@/features/desk/members';
import {
  calculateMembershipEndDate,
  getPlansForBranch,
  todayIsoDate,
} from '@/features/desk/members/lib/desk-member-registration';
import { matchesMemberCode, matchesMemberPhone } from '@/shared/utils/member-code';
import type {
  DeskSalesRenewalEligibility,
  DeskSalesTransactionRecord,
  DeskSalesTransactionsQuery,
  InitiateDeskSaleInput,
} from '../types/desk-sales.types';

export const DESK_SALES_PAGE_SIZE = 8;

export const DEFAULT_DESK_SALES_QUERY: DeskSalesTransactionsQuery = {
  search: '',
  status: 'all',
  type: 'all',
  page: 1,
};

function addCalendarDay(isoDate: string, days: number): string {
  const date = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Evaluates SRS FR-MEM-09 renewal rules for a member:
 * - ACTIVE / EXPIRING_SOON: starts the day after current expiration.
 * - EXPIRED (or no active period): starts on the payment date (today).
 * - PENDING / CANCELLED: renewal blocked (collect pending payment or start New Sale).
 */
export function evaluateDeskRenewalEligibility(
  member: DeskMemberRecord,
  referenceDate: Date = new Date()
): DeskSalesRenewalEligibility {
  const today = todayIsoDate(referenceDate);

  if (member.accountStatus === 'DEACTIVATED') {
    return {
      eligible: false,
      reason: 'Deactivated member accounts cannot renew a membership.',
      suggestedStartDate: today,
    };
  }

  if (member.membershipStatus === 'PENDING') {
    return {
      eligible: false,
      reason:
        'This member already has a pending membership awaiting payment. Collect that payment instead of creating a duplicate renewal.',
      suggestedStartDate: today,
    };
  }

  if (member.membershipStatus === 'CANCELLED') {
    return {
      eligible: false,
      reason:
        'Cancelled memberships cannot be renewed. Use New Sale to start a new membership plan.',
      suggestedStartDate: today,
    };
  }

  if (!member.membershipPlanName) {
    return {
      eligible: false,
      reason: 'Member has no prior membership plan. Use New Sale to sell an initial plan.',
      suggestedStartDate: today,
    };
  }

  const isExpiredByStatusOrDate =
    member.membershipStatus === 'EXPIRED' ||
    !member.membershipExpiresAt ||
    member.membershipExpiresAt.slice(0, 10) < today;

  const suggestedStartDate = isExpiredByStatusOrDate
    ? today
    : addCalendarDay(member.membershipExpiresAt!, 1);

  return {
    eligible: true,
    reason: null,
    suggestedStartDate,
  };
}

export function computeSaleCoverageDates(args: {
  member: DeskMemberRecord;
  transactionType: InitiateDeskSaleInput['transactionType'];
  period: DeskPlanOption['period'];
  requestedStartDate?: string;
  referenceDate?: Date;
}): { startDate: string; endDate: string } {
  const today = todayIsoDate(args.referenceDate);
  if (args.transactionType === 'RENEWAL') {
    const eligibility = evaluateDeskRenewalEligibility(args.member, args.referenceDate);
    const startDate = eligibility.suggestedStartDate;
    return {
      startDate,
      endDate: calculateMembershipEndDate(startDate, args.period),
    };
  }

  const startDate =
    args.requestedStartDate && /^\d{4}-\d{2}-\d{2}$/.test(args.requestedStartDate)
      ? args.requestedStartDate
      : today;
  return {
    startDate,
    endDate: calculateMembershipEndDate(startDate, args.period),
  };
}

export function validateSaleInitiation(args: {
  input: InitiateDeskSaleInput;
  member: DeskMemberRecord | null;
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  referenceDate?: Date;
}): string | null {
  const { input, member, branchOptions, planOptions, referenceDate = new Date() } = args;

  if (!member) {
    return 'Select a gym member before initiating a transaction.';
  }

  if (member.accountStatus === 'DEACTIVATED') {
    return 'Deactivated member accounts cannot purchase or renew memberships.';
  }

  const branch = branchOptions.find((item) => item.id === input.branchId);
  if (!branch || !branch.isActive) {
    return 'Select an active branch (FR-MEM-14).';
  }

  const validPlans = getPlansForBranch(planOptions, branch.id);
  const plan = validPlans.find((item) => item.id === input.planId);
  if (!plan) {
    return 'Select a membership plan valid at the chosen branch.';
  }

  if (input.transactionType === 'RENEWAL') {
    const eligibility = evaluateDeskRenewalEligibility(member, referenceDate);
    if (!eligibility.eligible) {
      return eligibility.reason ?? 'This member is not eligible for renewal.';
    }
  } else {
    const today = todayIsoDate(referenceDate);
    if (
      input.startDate &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) || input.startDate < today)
    ) {
      return 'Start date must be today or a future date.';
    }
  }

  return null;
}

export function matchesTransactionSearch(
  tx: DeskSalesTransactionRecord,
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  if (tx.memberName.toLowerCase().includes(q)) return true;
  if (tx.planName.toLowerCase().includes(q)) return true;
  if (tx.reference.toLowerCase().includes(q)) return true;
  if (tx.receipt?.receiptNumber.toLowerCase().includes(q)) return true;
  if (matchesMemberCode(tx.memberCode, rawQuery)) return true;
  if (matchesMemberPhone(tx.memberPhone, rawQuery)) return true;

  return false;
}

export function applyDeskSalesQuery(
  transactions: DeskSalesTransactionRecord[],
  query: DeskSalesTransactionsQuery
): DeskSalesTransactionRecord[] {
  return transactions
    .filter((tx) => {
      if (query.status !== 'all' && tx.paymentStatus !== query.status) return false;
      if (query.type !== 'all' && tx.transactionType !== query.type) return false;
      return matchesTransactionSearch(tx, query.search);
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
