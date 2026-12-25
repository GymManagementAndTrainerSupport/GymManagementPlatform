import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { portalInteractiveCard } from '@/shared/layout/portal/portal-styles';
import { formatMemberShortDate } from '../lib/format-date';
import type {
  MemberMembershipSummary,
  MembershipPaymentStatus,
  MembershipStatus,
} from '../types/member-dashboard.types';

const STATUS_BADGES: Record<MembershipStatus, { label: string; badgeClass: string }> = {
  ACTIVE: {
    label: 'Active',
    badgeClass: 'border-brand-400/35 bg-brand-400/15 text-brand-300',
  },
  EXPIRING_SOON: {
    label: 'Expiring Soon',
    badgeClass: 'border-amber-300/40 bg-amber-400/15 text-amber-200',
  },
  PENDING: {
    label: 'Pending',
    badgeClass: 'border-sky-300/40 bg-sky-400/15 text-sky-200',
  },
  EXPIRED: {
    label: 'Expired',
    badgeClass: 'border-rose-300/40 bg-rose-400/15 text-rose-200',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'border-white/25 bg-white/10 text-white/75',
  },
};

const RELEVANT_PAYMENT_LABELS: Partial<
  Record<MembershipPaymentStatus, { label: string; textClass: string }>
> = {
  PENDING: { label: 'Payment pending', textClass: 'text-amber-200' },
  FAILED: { label: 'Payment failed', textClass: 'text-rose-200' },
};

export function MembershipSummaryCard({
  locale,
  membership,
}: {
  locale: Locale;
  membership: MemberMembershipSummary | null;
}) {
  const paymentAlert = membership?.latestPaymentStatus
    ? RELEVANT_PAYMENT_LABELS[membership.latestPaymentStatus]
    : undefined;

  return (
    <Link
      href={`/${locale}/member/membership`}
      aria-label={membership ? `Membership: ${membership.planName}` : 'Membership'}
      className={`${portalInteractiveCard} flex flex-col justify-between`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium tracking-[0.04em] text-white/80 uppercase">
          Membership
        </span>
        {membership && (
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${STATUS_BADGES[membership.status].badgeClass}`}
          >
            {STATUS_BADGES[membership.status].label}
          </span>
        )}
      </div>

      {membership ? (
        <div className="mt-4">
          <p className="text-lg font-semibold tracking-tight text-white">{membership.planName}</p>
          <p className="mt-1.5 text-xs text-white/75">
            {membership.status === 'EXPIRED' ? 'Expired ' : 'Expires '}
            <span className="font-medium text-white">
              {formatMemberShortDate(membership.expiresAt)}
            </span>
            {membership.status !== 'EXPIRED' && membership.status !== 'CANCELLED' && (
              <span className="text-white/65">
                {' · '}
                {membership.daysRemaining} {membership.daysRemaining === 1 ? 'day' : 'days'} left
              </span>
            )}
          </p>
          {paymentAlert && (
            <p className={`mt-1 text-xs font-medium ${paymentAlert.textClass}`}>
              {paymentAlert.label}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm font-semibold text-white">No active membership</p>
          <p className="mt-1 text-xs text-white/65">View available plans and renewals</p>
        </div>
      )}
    </Link>
  );
}
