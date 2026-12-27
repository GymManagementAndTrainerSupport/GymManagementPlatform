import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { MembershipStatusPill } from '@/shared/layout/portal/portal-status-pill';
import { portalInteractiveCard } from '@/shared/layout/portal/portal-styles';
import { formatMemberShortDate } from '../lib/format-date';
import type {
  MemberMembershipSummary,
  MembershipPaymentStatus,
} from '../types/member-dashboard.types';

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
        {membership && <MembershipStatusPill status={membership.status} />}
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
