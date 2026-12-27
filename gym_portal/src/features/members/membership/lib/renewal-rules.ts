import type {
  MemberMembershipDetails,
  MembershipBillingPeriod,
  RenewalEligibility,
} from '../types/membership.types';

/**
 * SRS FR-MEM-08: A monthly plan ends one month later (minus one day); a yearly plan ends
 * one year later (minus one day).
 */
export function calculatePeriodEndDate(
  startDateIso: string,
  billingPeriod: MembershipBillingPeriod
): string {
  const date = new Date(startDateIso);
  if (billingPeriod === 'YEARLY') {
    date.setUTCFullYear(date.getUTCFullYear() + 1);
  } else {
    date.setUTCMonth(date.getUTCMonth() + 1);
  }
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString();
}

export function addUtcDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

/**
 * Evaluates SRS FR-MEM-09 renewal eligibility and projected renewal dates:
 * - Active / Expiring Soon: renewal starts the day after current expiration.
 * - Expired: renewal starts immediately on the payment date.
 * - Pending / Cancelled: ineligible for online renewal.
 */
export function evaluateRenewalEligibility(
  membership: Pick<MemberMembershipDetails, 'status' | 'expiresAt'> | null,
  referenceDate: Date = new Date()
): RenewalEligibility | null {
  if (!membership) return null;

  const fallbackStart = referenceDate.toISOString();
  if (membership.status === 'PENDING') {
    return {
      eligible: false,
      reason:
        'A payment is already pending for this membership. Complete checkout or contact the front desk.',
      suggestedStartDate: fallbackStart,
      projectedEndDateByPeriod: {
        MONTHLY: calculatePeriodEndDate(fallbackStart, 'MONTHLY'),
        YEARLY: calculatePeriodEndDate(fallbackStart, 'YEARLY'),
      },
    };
  }

  if (membership.status === 'CANCELLED') {
    return {
      eligible: false,
      reason:
        'Cancelled memberships cannot be renewed online. Contact reception or register for a new plan.',
      suggestedStartDate: fallbackStart,
      projectedEndDateByPeriod: {
        MONTHLY: calculatePeriodEndDate(fallbackStart, 'MONTHLY'),
        YEARLY: calculatePeriodEndDate(fallbackStart, 'YEARLY'),
      },
    };
  }

  const startIso =
    membership.status === 'EXPIRED' ? fallbackStart : addUtcDays(membership.expiresAt, 1);

  return {
    eligible: true,
    reason: null,
    suggestedStartDate: startIso,
    projectedEndDateByPeriod: {
      MONTHLY: calculatePeriodEndDate(startIso, 'MONTHLY'),
      YEARLY: calculatePeriodEndDate(startIso, 'YEARLY'),
    },
  };
}
